"""Hybrid candidate ranking: explainable weights over skill, semantic, experience and quality signals."""
import numpy as np

from app.rag.embeddings import embedder
from app.rag.vector_store import splitter

WEIGHTS = {"skills": 0.40, "semantic": 0.25, "experience": 0.15, "quality": 0.20}


def jd_vector(job_description: str) -> np.ndarray:
    pieces = splitter.split_text(job_description) or [job_description]
    vec = embedder.embed(pieces).mean(axis=0)
    return vec / (np.linalg.norm(vec) or 1)


def match(profile: dict, ats: dict, jd: dict, jd_vec: np.ndarray, resume_vecs: np.ndarray) -> dict:
    have = set(profile.get("skills", []))
    must = jd["must_have"] or jd["skills"]
    nice = [s for s in jd["skills"] if s not in must]
    must_hit = [s for s in must if s in have]
    nice_hit = [s for s in nice if s in have]
    skills = (0.75 * len(must_hit) / len(must) if must else 0.75) + (0.25 * len(nice_hit) / len(nice) if nice else 0.25)

    sims = resume_vecs @ jd_vec if len(resume_vecs) else np.array([0.0])
    top = float(np.sort(sims)[-3:].mean())
    semantic = float(np.clip((top - 0.15) / 0.5, 0, 1))  # MiniLM JD-resume cosine typically lands in 0.15-0.65

    years = profile.get("years_experience") or 0
    need = jd.get("min_years") or 0
    experience = 1.0 if need == 0 else min(years / need, 1.0)
    if need and years > need * 3:
        experience = 0.85  # likely over-qualified for the band

    quality = ats["score"] / 100
    components = {"skills": skills, "semantic": semantic, "experience": experience, "quality": quality}
    overall = round(100 * sum(WEIGHTS[k] * v for k, v in components.items()))
    return {
        "overall": overall,
        "components": {k: round(v * 100) for k, v in components.items()},
        "must_have_hit": must_hit,
        "must_have_missing": [s for s in must if s not in have],
        "nice_hit": nice_hit,
        "semantic_raw": round(top, 3),
    }


def recommendation(overall: int) -> str:
    if overall >= 78:
        return "Strong Hire"
    if overall >= 62:
        return "Hire"
    if overall >= 45:
        return "Maybe"
    return "No Hire"
