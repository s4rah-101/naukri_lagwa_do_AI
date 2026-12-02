from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.agents import coordinator, ideal_resume_agent, interview_agent
from app.agents.llm import PERSONAS, engine_name
from app.database.mongodb import db, now_iso
from app.models.user import AnswerRequest
from app.routers.resume import read_resume
from app.security import current_user
from app.services.skills import ROLE_PROFILES, roles_by_family

router = APIRouter(prefix="/api/candidate", tags=["candidate"])
MAX_QUESTIONS = 6


@router.get("/meta")
async def meta():
    return {
        "personas": [{"id": k, "name": v["name"], "emoji": v["emoji"]} for k, v in PERSONAS.items()],
        "interviewers": [{"id": k, "name": v["name"], "emoji": v["emoji"]} for k, v in interview_agent.INTERVIEWERS.items()],
        "roles": list(ROLE_PROFILES),
        "role_groups": [{"family": f, "roles": roles} for f, roles in roles_by_family().items()],
    }


def _summary(doc: dict) -> dict:
    return {
        "id": doc["id"], "created_at": doc["created_at"], "filename": doc["filename"],
        "name": doc["profile"].get("name"), "target_role": doc["ats"]["target_role"],
        "score": doc["ats"]["score"], "verdict": doc["ats"]["verdict"], "persona": doc["persona"],
    }


async def _owned(collection, doc_id: str, user: dict) -> dict:
    doc = await collection.get(doc_id)
    if not doc or (doc["user_id"] != user["id"] and user["role"] != "admin"):
        raise HTTPException(404, "Not found. It may belong to someone else.")
    return doc


async def _benchmark() -> int:
    """'Sharma ji ka beta' score = 90th percentile across all analyses (never below 85)."""
    scores = sorted(a["ats"]["score"] for a in await db.analyses.find())
    if len(scores) < 5:
        return 88
    return max(85, scores[int(len(scores) * 0.9) - 1])


@router.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    target_role: str = Form(""),
    job_description: str = Form(""),
    persona: str = Form("hr_didi"),
    user: dict = Depends(current_user),
):
    text = await read_resume(file)
    persona = persona if persona in PERSONAS else "hr_didi"
    result = await coordinator.analyze_candidate(text, target_role, job_description[:8000], persona, await _benchmark())
    doc = await db.analyses.insert({
        "user_id": user["id"], "demo": bool(user.get("demo")), "filename": file.filename, "persona": persona,
        "job_description": job_description[:8000], "text": text[:20000],
        **{k: result[k] for k in ("profile", "ats", "feedback", "persona_test", "interview", "roadmap", "projects", "plan",
                                  "ideal_resume", "review", "sources", "engines", "trace")},
        "tool_calls": result.get("tool_calls", []),
    })
    return await get_analysis(doc["id"], user)


@router.get("/analyses")
async def list_analyses(user: dict = Depends(current_user)):
    return [_summary(d) for d in await db.analyses.find({"user_id": user["id"]})]


@router.get("/analyses/{analysis_id}")
async def get_analysis(analysis_id: str, user: dict = Depends(current_user)):
    doc = await _owned(db.analyses, analysis_id, user)
    history = [s for s in await db.analyses.find({"user_id": doc["user_id"]}) if s["id"] != doc["id"]]
    if not doc.get("ideal_resume") and doc.get("text") and doc.get("feedback"):  # reports saved before the builder existed
        doc["ideal_resume"] = ideal_resume_agent.build(doc["text"], doc["profile"], doc["ats"], doc["feedback"],
                                                       doc.get("projects"), doc.get("roadmap"))
    return {
        **{k: v for k, v in doc.items() if k != "text"},
        "benchmark": await _benchmark(),
        "previous_score": history[0]["ats"]["score"] if history else None,
    }


# ------------------------------------------------------------------ mock interview

class StartInterview(BaseModel):
    interviewer: Literal["hr_uncle", "startup_founder", "bigtech_panel"] = "startup_founder"


@router.post("/analyses/{analysis_id}/interview")
async def start_interview(analysis_id: str, body: StartInterview, user: dict = Depends(current_user)):
    doc = await _owned(db.analyses, analysis_id, user)
    who = interview_agent.INTERVIEWERS[body.interviewer]
    plan = interview_agent.build_plan(doc["interview"], body.interviewer)
    greeting = {
        "hr_uncle": "Good morning! Please be comfortable. Shall we start?",
        "startup_founder": "Hey! Let's start quickly, I have a board meeting in 20 minutes 😅",
        "bigtech_panel": "Hi, thanks for joining. This round will cover your background, projects and problem solving.",
    }[body.interviewer]
    session = await db.interviews.insert({
        "user_id": user["id"], "analysis_id": analysis_id, "interviewer": body.interviewer,
        "role": doc["ats"]["target_role"], "skills": doc["profile"].get("skills", []), "plan": plan,
        "greeting": greeting, "turns": [{"question": plan[0], "asked_at": now_iso()}], "status": "active",
        "max_questions": MAX_QUESTIONS,
    })
    return {**session, "interviewer_info": who}


@router.post("/interviews/{session_id}/answer")
async def answer(session_id: str, body: AnswerRequest, user: dict = Depends(current_user)):
    session = await _owned(db.interviews, session_id, user)
    if session["status"] != "active":
        raise HTTPException(400, "This interview has already finished.")
    evaluation, used = await interview_agent.evaluate(session, body.answer)
    turns = session["turns"]
    turns[-1].update({"answer": body.answer, "evaluation": evaluation, "engine": engine_name(used)})
    fields = {"turns": turns}
    if len(turns) >= session["max_questions"]:
        fields["status"] = "completed"
        fields["report"] = interview_agent.final_report({**session, "turns": turns})
    else:
        turns.append({"question": evaluation["next_question"], "asked_at": now_iso()})
    updated = await db.interviews.update(session_id, fields)
    return {**updated, "interviewer_info": interview_agent.INTERVIEWERS[session["interviewer"]]}


@router.get("/analyses/{analysis_id}/interviews")
async def list_interviews(analysis_id: str, user: dict = Depends(current_user)):
    await _owned(db.analyses, analysis_id, user)
    return await db.interviews.find({"analysis_id": analysis_id})
