import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.agents import llm
from app.config import settings
from app.database.mongodb import db
from app.rag import vector_store
from app.rag.embeddings import embedder
from app.routers import admin, analytics, auth, candidate, recruiter, resume

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("naukri")
rag_state = {"knowledge_chunks": 0, "ready": False}


def _warm_up():
    embedder.load()
    rag_state["knowledge_chunks"] = vector_store.index_knowledge()
    rag_state["ready"] = True


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.connect()
    # loading MiniLM + indexing the knowledge base takes a few seconds; don't block startup
    task = asyncio.create_task(asyncio.to_thread(_warm_up))
    log.info("LLM: %s", settings.llm_model if settings.llm_enabled else "disabled (heuristic engine)")
    yield
    task.cancel()


app = FastAPI(
    title="Naukri Lagwa Do API",
    description="AI Recruitment Intelligence Platform: candidate, recruiter and placement-cell agents.",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, resume, candidate, recruiter, analytics, admin):
    app.include_router(r.router)


@app.exception_handler(Exception)
async def unhandled(_: Request, exc: Exception):
    log.exception("Unhandled error")
    return JSONResponse(status_code=500, content={"detail": "Something went wrong on the server. Please try again in a moment."})


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "llm": {"enabled": settings.llm_enabled, "model": settings.llm_model if settings.llm_enabled else "heuristic",
                **llm.status},
        "embeddings": embedder.backend,
        "store": db.backend,
        "rag": rag_state,
    }
