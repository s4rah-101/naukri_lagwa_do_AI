"""Resume Parser Agent: heuristic structure + LLM entity extraction."""
from app.agents.llm import structured
from app.models.resume import CandidateProfile
from app.services.resume_parser import heuristic_profile
from app.services.skills import extract_skills

SYSTEM = (
    "You are an expert resume parser for the Indian job market. Extract the candidate profile exactly as written. "
    "Do not guess missing fields: leave them empty. Normalise city names (Bangalore -> Bengaluru, Gurgaon -> Gurugram)."
)


async def parse(text: str, use_llm: bool = True) -> tuple[dict, bool]:
    """Returns (profile, used_llm). Section/bullet structure always comes from the heuristic
    parser because the ATS scorer depends on it; the LLM refines identity fields + skills."""
    profile = heuristic_profile(text)
    profile["extra_skills"] = []
    profile["headline"] = ""
    if not use_llm:
        return profile, False

    result = await structured(CandidateProfile, SYSTEM, f"RESUME:\n{text[:12000]}", temperature=0)
    if not result:
        return profile, False

    for field in ("name", "email", "phone", "location", "linkedin", "github", "headline"):
        if getattr(result, field):
            profile[field] = getattr(result, field)
    if result.years_experience:
        profile["years_experience"] = round(float(result.years_experience), 1)
    if result.degrees:
        profile["degrees"] = result.degrees
    # canonicalise LLM skills into the taxonomy so analytics stay consistent
    canonical = set(profile["skills"])
    for skill in result.skills:
        matched = extract_skills(f", {skill} ,")
        if matched:
            canonical.update(matched)
        elif skill.lower() not in {s.lower() for s in profile["extra_skills"]}:
            profile["extra_skills"].append(skill)
    profile["skills"] = sorted(canonical)
    profile["extra_skills"] = profile["extra_skills"][:20]
    return profile, True
