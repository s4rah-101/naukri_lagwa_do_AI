from app.rag import vector_store


def retrieve_knowledge(query: str, k: int = 4) -> list[dict]:
    return vector_store.query(vector_store.KNOWLEDGE, query, k=k)


def search_talent_pool(job_id: str, question: str, k: int = 8) -> list[dict]:
    return vector_store.query(vector_store.job_collection(job_id), question, k=k)


def format_context(docs: list[dict]) -> str:
    return "\n\n".join(f"[{d.get('source', d.get('name', 'doc'))} > {d.get('heading', '')}]\n{d['text']}" for d in docs)


def cite(docs: list[dict]) -> list[dict]:
    """Compact citations returned to the UI so users can see what grounded the answer."""
    return [{"source": d.get("source", ""), "heading": d.get("heading", ""), "score": d["score"]} for d in docs]
