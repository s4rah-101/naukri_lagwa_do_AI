"""Recruiter Copilot Agent: candidate notes, side-by-side comparison, talent-pool Q&A (RAG)."""
import json

from app.agents.llm import GUARDRAILS, structured
from app.models.job import Comparison, ComparisonRow, PoolAnswer, RecruiterNote
from app.rag.retriever import search_talent_pool
from app.services.ranking_service import recommendation

NOTE_SYSTEM = f"""You are the Recruiter Copilot of 'Naukri Lagwa Do'. Write crisp, evidence-based screening notes
for an Indian tech recruiter. Base every claim on the resume and the deterministic match report. The one-liner can
use light desi/cricket banter. Do not let name, gender, college or location influence the recommendation. {GUARDRAILS}"""

COMPARE_SYSTEM = f"""You are a fair hiring-panel chair comparing shortlisted candidates for one job. Be fair and
evidence-based; judge only job-relevant signals. Keep the host voice fun but the analysis rigorous. {GUARDRAILS}"""

POOL_SYSTEM = """You answer a recruiter's question about their talent pool using ONLY the resume excerpts provided.
If the excerpts don't contain the answer, say so. Mention candidates by name."""

CRICKET = [
    (85, "Opening batsman material. Straight into the playing XI 🏏"),
    (72, "Reliable middle order. Scores runs under pressure."),
    (58, "All-rounder potential, needs a little net practice."),
    (45, "Bench strength. Call up if there's an injury."),
    (0, "Let them play domestic cricket for now."),
]


def heuristic_note(profile: dict, ats: dict, m: dict) -> RecruiterNote:
    rec = recommendation(m["overall"])
    strengths = []
    if m["must_have_hit"]:
        n = len(m['must_have_hit'])
        strengths.append(f"Has {n} must-have skill{'s' if n != 1 else ''}: {', '.join(m['must_have_hit'][:5])}")
    if m["components"]["experience"] >= 90:
        years = profile.get("years_experience") or 0
        strengths.append(f"{years:g} yr{'s' if years != 1 else ''} experience meets the requirement")
    if ats["stats"]["quantified_bullets"] >= 3:
        strengths.append(f"Impact-oriented resume ({ats['stats']['quantified_bullets']} quantified achievements)")
    if m["components"]["semantic"] >= 60:
        strengths.append("Experience narrative closely matches the JD")
    concerns = []
    if m["must_have_missing"]:
        concerns.append(f"Missing must-haves: {', '.join(m['must_have_missing'][:4])}")
    if m["components"]["experience"] < 70:
        concerns.append("Experience below the JD's minimum")
    if ats["stats"]["quantified_bullets"] < 2:
        concerns.append("Few measurable outcomes; impact unclear")
    focus = [f"Walk me through a production problem you solved using {s}." for s in m["must_have_hit"][:2]]
    focus += [f"How would you get up to speed on {s} in your first month?" for s in m["must_have_missing"][:1]]
    focus = (focus + ["Tell me about your most impactful project and how you measured success."])[:3]
    one_liner = next(text for cutoff, text in CRICKET if m["overall"] >= cutoff)
    return RecruiterNote(
        one_liner=one_liner,
        summary=f"{profile.get('name', 'Candidate')}: {m['overall']}% match. Skills {m['components']['skills']}%, "
                f"semantic fit {m['components']['semantic']}%, experience {m['components']['experience']}%, resume quality {ats['score']}/100.",
        strengths=strengths[:4] or ["Parseable resume with relevant keywords"],
        concerns=concerns[:3] or ["No major gaps against the JD"],
        interview_focus=focus,
        recommendation=rec,
    )


async def note(text: str, profile: dict, ats: dict, m: dict, job_description: str) -> tuple[dict, bool]:
    user = (f"JOB DESCRIPTION:\n{job_description[:4000]}\n\nMATCH REPORT:\n{json.dumps(m)}\n"
            f"ATS SCORE: {ats['score']}\n\nRESUME:\n{text[:8000]}")
    result = await structured(RecruiterNote, NOTE_SYSTEM, user, temperature=0.5)
    if result:
        return result.model_dump(), True
    return heuristic_note(profile, ats, m).model_dump(), False


def _fallback_compare(cands: list[dict]) -> Comparison:
    def best(vals, higher=True):
        if len(set(vals)) == 1:
            return -1
        return vals.index(max(vals) if higher else min(vals))

    def row(dim, vals, fmt=str, higher=True):
        return ComparisonRow(dimension=dim, values=[fmt(v) for v in vals], best_index=best(vals, higher))

    m = [c["match"] for c in cands]
    rows = [
        row("Overall match", [x["overall"] for x in m], lambda v: f"{v}%"),
        row("Must-have skills", [len(x["must_have_hit"]) for x in m], lambda v: f"{v} matched"),
        row("Semantic JD fit", [x["components"]["semantic"] for x in m], lambda v: f"{v}%"),
        row("Experience", [c["profile"].get("years_experience") or 0 for c in cands], lambda v: f"{v:g} yrs"),
        row("Resume quality (ATS)", [c["ats"]["score"] for c in cands], lambda v: f"{v}/100"),
        row("Quantified impact", [c["ats"]["stats"]["quantified_bullets"] for c in cands], lambda v: f"{v} bullets"),
        row("Missing must-haves", [len(x["must_have_missing"]) for x in m], lambda v: f"{v} gap{'s' if v != 1 else ''}", higher=False),
    ]
    winner = max(range(len(cands)), key=lambda i: m[i]["overall"])
    name = cands[winner]["profile"].get("name", "Candidate")
    return Comparison(
        winner_index=winner,
        verdict=f"Locked in 🔒 {name} wins with a {m[winner]['overall']}% match, leading on "
                f"{sum(1 for r in rows if r.best_index == winner)} of {len(rows)} dimensions.",
        rows=rows,
        pick_if=[_pick_if(i, cands, rows) for i in range(len(cands))],
    )


def _pick_if(i: int, cands: list[dict], rows: list[ComparisonRow]) -> str:
    """What makes candidate i different: dimensions they lead + skills nobody else in the shortlist has."""
    c = cands[i]
    others = set().union(*(set(o["profile"].get("skills", [])) for j, o in enumerate(cands) if j != i))
    unique = [s for s in c["profile"].get("skills", []) if s not in others]
    leads = [r.dimension.lower() for r in rows if r.best_index == i and r.dimension != "Overall match"]
    parts = []
    if leads:
        parts.append("the best " + ", ".join(leads[:2]))
    if unique:
        parts.append("extra skills nobody else here has: " + ", ".join(unique[:3]))
    reason = " + ".join(parts) or "a solid all-rounder at a similar level to the others"
    return f"Pick {c['profile'].get('name', 'Candidate')} if you want {reason}"


async def compare(cands: list[dict], job_description: str) -> tuple[dict, bool]:
    blocks = [f"CANDIDATE {i} ({c['profile'].get('name')}):\nMATCH: {json.dumps(c['match'])}\nATS: {c['ats']['score']}\n"
              f"SKILLS: {', '.join(c['profile'].get('skills', []))}\nYEARS: {c['profile'].get('years_experience')}\n"
              f"RESUME EXCERPT:\n{c['text'][:3000]}" for i, c in enumerate(cands)]
    user = f"JOB DESCRIPTION:\n{job_description[:3000]}\n\n" + "\n\n".join(blocks)
    result = await structured(Comparison, COMPARE_SYSTEM, user, temperature=0.5)
    if result and len(result.rows) and all(len(r.values) == len(cands) for r in result.rows):
        return result.model_dump(), True
    return _fallback_compare(cands).model_dump(), False


async def ask_pool(job_id: str, question: str) -> tuple[dict, bool]:
    hits = search_talent_pool(job_id, question, k=8)
    sources = [{"candidate_id": h["candidate_id"], "name": h["name"], "excerpt": h["text"][:280], "score": h["score"]} for h in hits]
    if not hits:
        return {"answer": "The talent pool is empty. Upload some resumes first.", "candidates": [], "sources": []}, False
    excerpts = "\n\n".join(f"[{h['name']}]\n{h['text']}" for h in hits)
    result = await structured(PoolAnswer, POOL_SYSTEM, f"QUESTION: {question}\n\nRESUME EXCERPTS:\n{excerpts}", temperature=0.2)
    if result:
        return {**result.model_dump(), "sources": sources}, True
    names = list(dict.fromkeys(h["name"] for h in hits if h["score"] > 0.25))[:5]
    answer = (f"Most relevant candidates for \"{question}\": {', '.join(names)}. See the matching resume excerpts below."
              if names else "No strong match found. Try rephrasing the question with different keywords.")
    return {"answer": answer, "candidates": names, "sources": sources}, False
