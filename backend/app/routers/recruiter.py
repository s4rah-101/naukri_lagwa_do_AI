import asyncio

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.agents import coordinator, recruiter_agent
from app.agents.llm import engine_name
from app.config import settings
from app.database.mongodb import db, new_id
from app.models.job import AskRequest, CompareRequest, StatusUpdate
from app.rag import vector_store
from app.routers.resume import read_resume
from app.security import require_role
from app.services import ranking_service
from app.services.ats_service import parse_job_description

router = APIRouter(prefix="/api/recruiter", tags=["recruiter"])
recruiter = require_role("recruiter")


def _public_candidate(c: dict) -> dict:
    return {k: v for k, v in c.items() if k != "text"}


def _ranked(candidates: list[dict]) -> list[dict]:
    ranked = sorted(candidates, key=lambda c: -c["match"]["overall"])
    for i, c in enumerate(ranked, 1):
        c["rank"] = i
    return ranked


async def _owned_job(job_id: str, user: dict) -> dict:
    job = await db.jobs.get(job_id)
    if not job or (job["user_id"] != user["id"] and user["role"] != "admin"):
        raise HTTPException(404, "Job not found.")
    return job


async def _screen(job: dict, files: list[UploadFile]) -> tuple[list[dict], list[dict]]:
    if not files:
        raise HTTPException(400, "Upload at least one resume.")
    if len(files) > settings.max_batch_files:
        raise HTTPException(400, f"Up to {settings.max_batch_files} resumes at a time.")
    jd_vec = await asyncio.to_thread(ranking_service.jd_vector, job["description"])
    seen_emails = {c["profile"].get("email") for c in job.get("candidates", []) if c["profile"].get("email")}
    skipped, texts = [], []
    for f in files:
        try:
            texts.append((f.filename, await read_resume(f)))
        except HTTPException as exc:
            skipped.append({"filename": f.filename, "reason": exc.detail})

    async def one(filename: str, text: str) -> dict:
        cid = new_id()
        result = await coordinator.screen_candidate(text, job["id"], cid, job["description"], job["jd"], jd_vec)
        return {"id": cid, "filename": filename, "status": "new", "text": text[:15000], **result}

    screened = await asyncio.gather(*(one(fn, t) for fn, t in texts))
    for c in screened:
        email = c["profile"].get("email")
        c["duplicate"] = bool(email and email in seen_emails)
        if email:
            seen_emails.add(email)
    return list(screened), skipped


def _job_view(job: dict, skipped: list | None = None) -> dict:
    cands = [_public_candidate(c) for c in job.get("candidates", [])]
    return {**{k: v for k, v in job.items() if k != "candidates"}, "candidates": cands, "skipped": skipped or []}


@router.post("/jobs")
async def create_job(
    title: str = Form(...),
    description: str = Form(...),
    files: list[UploadFile] = File(...),
    user: dict = Depends(recruiter),
):
    if len(description.split()) < 15:
        raise HTTPException(422, "Please write a more detailed JD (at least 15 words) so matching works well.")
    job = await db.jobs.insert({
        "user_id": user["id"], "demo": bool(user.get("demo")), "title": title.strip()[:120],
        "description": description[:10000], "jd": parse_job_description(description), "candidates": [],
    })
    try:
        candidates, skipped = await _screen(job, files)
    except HTTPException:
        await db.jobs.delete_many({"id": job["id"]})
        raise
    job = await db.jobs.update(job["id"], {"candidates": _ranked(candidates)})
    return _job_view(job, skipped)


@router.post("/jobs/{job_id}/candidates")
async def add_candidates(job_id: str, files: list[UploadFile] = File(...), user: dict = Depends(recruiter)):
    job = await _owned_job(job_id, user)
    candidates, skipped = await _screen(job, files)
    job = await db.jobs.update(job_id, {"candidates": _ranked(job["candidates"] + candidates)})
    return _job_view(job, skipped)


@router.get("/jobs")
async def list_jobs(user: dict = Depends(recruiter)):
    query = {} if user["role"] == "admin" else {"user_id": user["id"]}
    out = []
    for j in await db.jobs.find(query):
        cands = j.get("candidates", [])
        out.append({
            "id": j["id"], "title": j["title"], "created_at": j["created_at"], "candidates": len(cands),
            "shortlisted": sum(c["status"] == "shortlisted" for c in cands),
            "top_match": max((c["match"]["overall"] for c in cands), default=0),
            "skills": j["jd"]["skills"][:8],
        })
    return out


@router.get("/jobs/{job_id}")
async def get_job(job_id: str, user: dict = Depends(recruiter)):
    return _job_view(await _owned_job(job_id, user))


@router.patch("/jobs/{job_id}/candidates/{candidate_id}")
async def set_status(job_id: str, candidate_id: str, body: StatusUpdate, user: dict = Depends(recruiter)):
    job = await _owned_job(job_id, user)
    for c in job["candidates"]:
        if c["id"] == candidate_id:
            c["status"] = body.status
            await db.jobs.update(job_id, {"candidates": job["candidates"]})
            return _public_candidate(c)
    raise HTTPException(404, "Candidate not found.")


@router.post("/jobs/{job_id}/compare")
async def compare(job_id: str, body: CompareRequest, user: dict = Depends(recruiter)):
    job = await _owned_job(job_id, user)
    by_id = {c["id"]: c for c in job["candidates"]}
    cands = [by_id[i] for i in body.candidate_ids if i in by_id]
    if len(cands) < 2:
        raise HTTPException(400, "Select at least 2 candidates to compare.")
    result, used = await recruiter_agent.compare(cands, job["description"])
    return {**result, "candidates": [{"id": c["id"], "name": c["profile"].get("name")} for c in cands], "engine": engine_name(used)}


@router.post("/jobs/{job_id}/ask")
async def ask(job_id: str, body: AskRequest, user: dict = Depends(recruiter)):
    await _owned_job(job_id, user)
    result, used = await recruiter_agent.ask_pool(job_id, body.question)
    return {**result, "engine": engine_name(used)}


@router.delete("/jobs/{job_id}")
async def delete_job(job_id: str, user: dict = Depends(recruiter)):
    await _owned_job(job_id, user)
    await db.jobs.delete_many({"id": job_id})
    await asyncio.to_thread(vector_store.drop_job, job_id)
    return {"deleted": job_id}
