from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.agents import ats_agent
from app.agents.llm import engine_name
from app.config import settings
from app.models.user import BulletRequest
from app.security import current_user
from app.services.resume_parser import UnsupportedFile, extract_text, heuristic_profile

router = APIRouter(prefix="/api/resume", tags=["resume"])


async def read_resume(file: UploadFile) -> str:
    data = await file.read()
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"{file.filename}: files must be under {settings.max_upload_mb}MB.")
    try:
        text = extract_text(file.filename or "resume.txt", data)
    except UnsupportedFile as exc:
        raise HTTPException(415, str(exc))
    if len(text.split()) < 30:
        raise HTTPException(422, f"{file.filename}: couldn't extract any text. Is it a scanned or image-only PDF? Please upload a text-based PDF or DOCX.")
    return text


@router.post("/parse")
async def parse_preview(file: UploadFile = File(...), _: dict = Depends(current_user)):
    text = await read_resume(file)
    return {"profile": heuristic_profile(text), "words": len(text.split())}


@router.post("/rewrite-bullet")
async def rewrite_bullet(body: BulletRequest, _: dict = Depends(current_user)):
    variants, used = await ats_agent.rewrite_bullet(body.bullet, body.role)
    return {"variants": variants, "engine": engine_name(used)}
