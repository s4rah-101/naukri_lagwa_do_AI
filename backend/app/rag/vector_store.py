"""ChromaDB wrapper: one collection for the career knowledge base, one per recruiter job."""
import hashlib
import logging
import re
from pathlib import Path

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import settings
from app.rag.embeddings import embedder

log = logging.getLogger(__name__)
KNOWLEDGE_DIR = Path(__file__).parent / "knowledge"
KNOWLEDGE = "knowledge"

_client = None
splitter = RecursiveCharacterTextSplitter(chunk_size=700, chunk_overlap=120)


def client():
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=str(settings.data_dir / "chroma"),
            settings=ChromaSettings(anonymized_telemetry=False),
        )
    return _client


def _collection(name: str):
    # embeddings are always supplied explicitly, so no embedding_function is configured
    return client().get_or_create_collection(name, metadata={"hnsw:space": "cosine"}, embedding_function=None)


def _knowledge_chunks() -> list[dict]:
    chunks = []
    for path in sorted(KNOWLEDGE_DIR.glob("*.md")):
        source = path.stem.replace("_", " ").title()
        for block in re.split(r"\n(?=## )", path.read_text("utf-8")):
            lines = block.strip().split("\n")
            if not lines or lines[0].startswith("# "):
                lines = lines[1:]
            if not lines:
                continue
            heading = lines[0].lstrip("# ").strip()
            body = "\n".join(lines[1:]).strip()
            for i, piece in enumerate(splitter.split_text(body) or [body]):
                chunks.append({"id": f"{path.stem}:{heading}:{i}", "text": f"{heading}\n{piece}", "source": source, "heading": heading})
    return chunks


def index_knowledge() -> int:
    """(Re)index the markdown knowledge base when its content changes."""
    chunks = _knowledge_chunks()
    digest = hashlib.md5("".join(c["text"] for c in chunks).encode()).hexdigest()
    col = _collection(KNOWLEDGE)
    if (col.metadata or {}).get("digest") == digest and col.count() == len(chunks):
        return len(chunks)
    client().delete_collection(KNOWLEDGE)
    col = client().create_collection(KNOWLEDGE, metadata={"hnsw:space": "cosine", "digest": digest}, embedding_function=None)
    col.add(
        ids=[c["id"] for c in chunks],
        documents=[c["text"] for c in chunks],
        embeddings=embedder.embed([c["text"] for c in chunks]).tolist(),
        metadatas=[{"source": c["source"], "heading": c["heading"]} for c in chunks],
    )
    log.info("Indexed %d knowledge chunks", len(chunks))
    return len(chunks)


def query(collection: str, text: str, k: int = 4, where: dict | None = None) -> list[dict]:
    col = _collection(collection)
    if col.count() == 0:
        return []
    res = col.query(
        query_embeddings=embedder.embed([text]).tolist(),
        n_results=min(k, col.count()),
        where=where,
    )
    return [
        {"text": doc, "score": round(1 - dist, 3), **(meta or {})}
        for doc, dist, meta in zip(res["documents"][0], res["distances"][0], res["metadatas"][0])
    ]


def job_collection(job_id: str) -> str:
    return f"job_{job_id}"


def add_resume(job_id: str, candidate_id: str, name: str, text: str):
    """Chunk + embed a resume into the job's talent pool. Returns chunk embeddings."""
    pieces = splitter.split_text(text) or [text]
    vectors = embedder.embed(pieces)
    _collection(job_collection(job_id)).add(
        ids=[f"{candidate_id}:{i}" for i in range(len(pieces))],
        documents=pieces,
        embeddings=vectors.tolist(),
        metadatas=[{"candidate_id": candidate_id, "name": name} for _ in pieces],
    )
    return vectors


def drop_job(job_id: str):
    try:
        client().delete_collection(job_collection(job_id))
    except Exception:
        pass
