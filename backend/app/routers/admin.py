from fastapi import APIRouter, Depends

from app.agents.llm import status as llm_status
from app.config import settings
from app.database.mongodb import db
from app.models.user import public_user
from app.rag.embeddings import embedder
from app.security import require_role
from app.services import demo_data

router = APIRouter(prefix="/api/admin", tags=["admin"])
admin = require_role("admin")


@router.post("/seed")
async def seed(count: int = 60, _: dict = Depends(admin)):
    await demo_data.clear()
    return await demo_data.seed(count=min(max(count, 5), 300))


@router.delete("/seed")
async def clear_seed(_: dict = Depends(admin)):
    return await demo_data.clear()


@router.get("/users")
async def users(_: dict = Depends(admin)):
    return [public_user(u) for u in await db.users.find()]


@router.get("/system")
async def system(_: dict = Depends(admin)):
    return {
        "llm": {"enabled": settings.llm_enabled, "model": settings.llm_model, **llm_status},
        "embeddings": embedder.backend,
        "store": db.backend,
    }
