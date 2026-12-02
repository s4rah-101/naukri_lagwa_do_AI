"""LangGraph orchestration of the multi-agent pipelines.

Candidate pipeline (fan-out, join, reflect-and-revise loop, synthesis):
    parse -> ats_score -> retrieve (RAG) -+-> ats_coach ----+
                                          +-> interview ----+
                                          +-> roadmap ------+-> review --(issues & budget left)--> revise --+
                                          +-> projects -----+     |  ^                                      |
                                              (ReAct tools)       |  +--------------------------------------+
                                                                  +--(passed / budget spent)--> synthesize -> ideal_resume -> END

Recruiter screening pipeline (one run per resume, executed concurrently):
    parse -> ats_score -> semantic_match -> recruiter_note -> END
"""
import asyncio
import operator
import time
from functools import wraps
from typing import Annotated, Any, TypedDict

from langgraph.graph import END, START, StateGraph

from app.agents import (ats_agent, career_agent, ideal_resume_agent, interview_agent, project_agent, recruiter_agent,
                        resume_agent, review_agent, synthesizer_agent)
from app.agents.llm import engine_name
from app.config import settings
from app.rag import vector_store
from app.rag.retriever import cite, format_context, retrieve_knowledge
from app.services import persona_tests, ranking_service
from app.services.ats_service import score_resume


def traced(agent: str, description: str):
    """Records each node's duration + engine so the UI can render the agent timeline."""

    def deco(fn):
        @wraps(fn)
        async def wrapper(state):
            t0 = time.perf_counter()
            out = await fn(state)
            engine = next(iter(out.pop("_engine", {}).values()), "rules")
            out["trace"] = [{"agent": agent, "description": description, "engine": engine,
                             "ms": round((time.perf_counter() - t0) * 1000)}]
            return out

        return wrapper

    return deco


# ------------------------------------------------------------------ candidate graph

class CandidateState(TypedDict, total=False):
    text: str
    target_role: str
    job_description: str
    persona: str
    benchmark: int
    persona_test: dict
    profile: dict
    ats: dict
    contexts: dict
    sources: Annotated[list, operator.add]
    feedback: dict
    interview: dict
    roadmap: dict
    projects: dict
    tool_calls: list
    review: dict
    revisions: int
    plan: dict
    ideal_resume: dict
    engines: Annotated[dict, operator.or_]
    trace: Annotated[list, operator.add]


MAX_REVISIONS = 1


@traced("Resume Parser", "Extracted structure, entities and skills from the document")
async def c_parse(s: CandidateState):
    profile, used = await resume_agent.parse(s["text"])
    return {"profile": profile, "engines": {"parser": engine_name(used)}, "_engine": {"e": engine_name(used)}}


@traced("ATS Scorer", "Scored 7 explainable ATS dimensions against role/JD keywords")
async def c_score(s: CandidateState):
    ats = score_resume(s["text"], s["profile"], s.get("target_role", ""), s.get("job_description", ""))
    return {"ats": ats}


@traced("Knowledge Retriever", "Pulled grounding notes from the career knowledge base (ChromaDB)")
async def c_retrieve(s: CandidateState):
    ats = s["ats"]
    role = ats["target_role"]
    issues = ", ".join(i["label"] for i in ats["issues"][:4])
    queries = {
        "feedback": f"How to fix resume issues: {issues}. ATS keywords for {role}.",
        "interview": f"Interview questions and preparation for {role}; HR round India; STAR method",
        "roadmap": f"{role} learning roadmap, skills {', '.join(ats['missing_keywords'][:5])}, Indian job market salary",
    }
    docs = {k: await asyncio.to_thread(retrieve_knowledge, q, 4) for k, q in queries.items()}
    return {"contexts": {k: format_context(v) for k, v in docs.items()},
            "sources": [dict(c, used_by=k) for k, v in docs.items() for c in cite(v)],
            "_engine": {"e": "chromadb"}}


@traced("ATS Coach", "Ran the chosen persona's own test, wrote persona feedback and rewrote weak bullets")
async def c_feedback(s: CandidateState):
    persona = s.get("persona", "hr_didi")
    fb, used = await ats_agent.coach(s["text"], s["profile"], s["ats"], persona,
                                     s.get("job_description", ""), s["contexts"]["feedback"])
    test = persona_tests.run(persona, s["text"], s["profile"], s["ats"], s.get("benchmark", 88))
    return {"feedback": fb, "persona_test": test, "engines": {"coach": engine_name(used)}, "_engine": {"e": engine_name(used)}}


@traced("Interview Coach", "Generated personalised technical, project, behavioural and HR questions")
async def c_interview(s: CandidateState):
    data, used = await interview_agent.prep(s["profile"], s["ats"], s.get("job_description", ""), s["contexts"]["interview"])
    return {"interview": data, "engines": {"interview": engine_name(used)}, "_engine": {"e": engine_name(used)}}


@traced("Career Strategist", "Mapped skill gaps into a 6-month roadmap")
async def c_roadmap(s: CandidateState):
    data, used = await career_agent.roadmap(s["profile"], s["ats"], s.get("target_role", ""), s["contexts"]["roadmap"])
    return {"roadmap": data, "engines": {"roadmap": engine_name(used)}, "_engine": {"e": engine_name(used)}}


def _project_engine(used: bool) -> str:
    return f"{settings.llm_model} + tools" if used else "catalogue set-cover"


@traced("Project Recommender", "Proposed portfolio projects that close skill gaps (ReAct tool loop when an LLM is configured)")
async def c_projects(s: CandidateState):
    data, used, meta = await project_agent.recommend(s["profile"], s["ats"], s["text"])
    return {"projects": data, "tool_calls": meta["tool_calls"], "sources": meta["sources"],
            "engines": {"projects": _project_engine(used)}, "_engine": {"e": _project_engine(used)}}


def _review(s: CandidateState) -> dict:
    return review_agent.review(s["text"], s["profile"], s["feedback"], s["roadmap"], s["projects"])


@traced("Quality Reviewer", "Checked outputs for fabricated quotes, redundant skills and gap coverage")
async def c_review(s: CandidateState):
    result = _review(s)
    return {"review": {**result, "revisions": s.get("revisions", 0)}}


@traced("Reviser", "Re-ran rejected agents with the reviewer's critique, then dropped anything still failing")
async def c_revise(s: CandidateState):
    rv = s["review"]
    out = {"revisions": s.get("revisions", 0) + 1, "_engine": {"e": settings.llm_model if settings.llm_enabled else "rules"}}
    if settings.llm_enabled:  # deterministic fallbacks would repeat the same answer, so only the LLM is re-asked
        jobs = {}
        if "ats_coach" in rv["revise"]:
            jobs["feedback"] = ats_agent.coach(s["text"], s["profile"], s["ats"], s.get("persona", "hr_didi"),
                                               s.get("job_description", ""), s["contexts"]["feedback"],
                                               review_agent.critique_for("ats_coach", rv))
        if "roadmap" in rv["revise"]:
            jobs["roadmap"] = career_agent.roadmap(s["profile"], s["ats"], s.get("target_role", ""), s["contexts"]["roadmap"],
                                                   review_agent.critique_for("roadmap", rv))
        if "projects" in rv["revise"]:
            jobs["projects"] = project_agent.recommend(s["profile"], s["ats"], s["text"], review_agent.critique_for("projects", rv))
        for key, res in zip(jobs, await asyncio.gather(*jobs.values())):
            out[key] = res[0]
    out["feedback"], out["roadmap"], out["projects"] = review_agent.sanitize(
        s["text"], s["profile"], out.get("feedback", s["feedback"]), out.get("roadmap", s["roadmap"]), out.get("projects", s["projects"]))
    return out


def route_after_review(s: CandidateState) -> str:
    """Conditional edge: loop back for one revision if the critic found problems, otherwise synthesise."""
    if not s["review"]["passed"] and s.get("revisions", 0) < MAX_REVISIONS:
        return "revise"
    return "synthesize"


@traced("Synthesizer", "Merged all agent findings into a prioritised overall action plan")
async def c_synthesize(s: CandidateState):
    plan, used = await synthesizer_agent.synthesize(s["ats"], s["feedback"], s["roadmap"], s["projects"], s["review"])
    return {"plan": plan, "engines": {"synthesizer": engine_name(used)}, "_engine": {"e": engine_name(used)}}


@traced("Resume Builder", "Rebuilt the resume with every reviewed fix applied (placeholders for unknown facts)")
async def c_ideal(s: CandidateState):
    return {"ideal_resume": ideal_resume_agent.build(s["text"], s["profile"], s["ats"], s["feedback"], s["projects"], s["roadmap"])}


SPECIALISTS = ("ats_coach", "interview", "roadmap", "projects")


def _candidate_graph():
    g = StateGraph(CandidateState)
    for name, fn in [("parse", c_parse), ("ats_score", c_score), ("retrieve", c_retrieve),
                     ("ats_coach", c_feedback), ("interview", c_interview), ("roadmap", c_roadmap),
                     ("projects", c_projects), ("review", c_review), ("revise", c_revise), ("synthesize", c_synthesize),
                     ("ideal_resume", c_ideal)]:
        g.add_node(name, fn)
    g.add_edge(START, "parse")
    g.add_edge("parse", "ats_score")
    g.add_edge("ats_score", "retrieve")
    for branch in SPECIALISTS:
        g.add_edge("retrieve", branch)
    g.add_edge(list(SPECIALISTS), "review")  # join: waits for all four specialists
    g.add_conditional_edges("review", route_after_review, {"revise": "revise", "synthesize": "synthesize"})
    g.add_edge("revise", "review")
    g.add_edge("synthesize", "ideal_resume")
    g.add_edge("ideal_resume", END)
    return g.compile()


candidate_graph = _candidate_graph()


async def analyze_candidate(text: str, target_role: str, job_description: str, persona: str,
                            benchmark: int = 88) -> dict[str, Any]:
    state = await candidate_graph.ainvoke({
        "text": text, "target_role": target_role, "job_description": job_description,
        "persona": persona, "benchmark": benchmark, "engines": {}, "trace": [], "sources": [], "revisions": 0,
    })
    state.pop("contexts", None)
    return state


# ------------------------------------------------------------------ recruiter graph

class ScreenState(TypedDict, total=False):
    text: str
    job_id: str
    candidate_id: str
    job_description: str
    jd: dict
    jd_vec: Any
    profile: dict
    ats: dict
    match: dict
    note: dict
    engines: Annotated[dict, operator.or_]
    trace: Annotated[list, operator.add]


@traced("Resume Parser", "Parsed resume structure and skills")
async def r_parse(s: ScreenState):
    profile, _ = await resume_agent.parse(s["text"], use_llm=False)  # notes use the LLM; parsing stays cheap at batch scale
    return {"profile": profile}


@traced("ATS Scorer", "Scored resume quality against the JD")
async def r_score(s: ScreenState):
    return {"ats": score_resume(s["text"], s["profile"], "", s["job_description"])}


@traced("Semantic Matcher", "Embedded resume into the talent pool and computed hybrid match")
async def r_match(s: ScreenState):
    vecs = await asyncio.to_thread(vector_store.add_resume, s["job_id"], s["candidate_id"], s["profile"]["name"], s["text"])
    return {"match": ranking_service.match(s["profile"], s["ats"], s["jd"], s["jd_vec"], vecs), "_engine": {"e": "minilm+chromadb"}}


@traced("Recruiter Copilot", "Wrote screening notes and recommendation")
async def r_note(s: ScreenState):
    data, used = await recruiter_agent.note(s["text"], s["profile"], s["ats"], s["match"], s["job_description"])
    return {"note": data, "engines": {"notes": engine_name(used)}, "_engine": {"e": engine_name(used)}}


def _screen_graph():
    g = StateGraph(ScreenState)
    nodes = [("parse", r_parse), ("ats_score", r_score), ("semantic_match", r_match), ("recruiter_note", r_note)]
    for name, fn in nodes:
        g.add_node(name, fn)
    g.add_edge(START, "parse")
    for (a, _), (b, _) in zip(nodes, nodes[1:]):
        g.add_edge(a, b)
    g.add_edge("recruiter_note", END)
    return g.compile()


screen_graph = _screen_graph()


async def screen_candidate(text: str, job_id: str, candidate_id: str, job_description: str, jd: dict, jd_vec) -> dict:
    state = await screen_graph.ainvoke({
        "text": text, "job_id": job_id, "candidate_id": candidate_id, "job_description": job_description,
        "jd": jd, "jd_vec": jd_vec, "engines": {}, "trace": [],
    })
    return {k: state[k] for k in ("profile", "ats", "match", "note", "engines", "trace")}
