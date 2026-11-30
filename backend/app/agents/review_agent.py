"""Quality Reviewer Agent: the critic in the reflect-and-revise loop.

Checks the specialists' outputs against the resume and each other with deterministic rules (cheap, reproducible,
works offline). Findings are fed back to the failing agents as a critique; whatever still fails after the revision
budget is removed by `sanitize`, so hallucinated quotes never reach the user.
"""
import re
from difflib import SequenceMatcher

MIN_PROJECTS = 2


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9+#.%]+", " ", s.lower()).strip()


def quoted_in_resume(quote: str, text: str, threshold: float = 0.85) -> bool:
    """True if `quote` appears in the resume verbatim or nearly so (PDF extraction mangles spacing/bullets)."""
    q, doc = _norm(quote), _norm(text)
    if not q or q in doc:
        return True
    lines = [_norm(l) for l in text.splitlines() if l.strip()]
    # bullets can wrap across lines in extracted PDF text, so also compare against adjacent-line joins
    windows = lines + [f"{a} {b}" for a, b in zip(lines, lines[1:])]
    return any(SequenceMatcher(None, q, w).ratio() >= threshold for w in windows)


def review(text: str, profile: dict, feedback: dict, roadmap: dict, projects: dict) -> dict:
    have = {s.lower() for s in profile.get("skills", [])}
    gaps = {s.lower() for s in roadmap.get("skill_gaps", [])} | {s.lower() for s in feedback.get("keywords_to_add", [])}
    issues: list[dict] = []

    def flag(agent: str, check: str, detail: str):
        issues.append({"agent": agent, "check": check, "detail": detail})

    for imp in feedback.get("improvements", []):
        if imp.get("before") and not quoted_in_resume(imp["before"], text):
            flag("ats_coach", "grounded_quote", f"'before' text is not in the resume: \"{imp['before'][:90]}\"")
    for kw in feedback.get("keywords_to_add", []):
        if kw.lower() in have:
            flag("ats_coach", "redundant_keyword", f"Suggests adding '{kw}', which the resume already lists")

    for skill in roadmap.get("skill_gaps", []):
        if skill.lower() in have:
            flag("roadmap", "redundant_gap", f"Lists '{skill}' as a gap, but the resume already has it")
    if not roadmap.get("milestones"):
        flag("roadmap", "complete", "Roadmap has no milestones")

    ideas = projects.get("projects", [])
    if len(ideas) < MIN_PROJECTS:
        flag("projects", "enough_projects", f"Only {len(ideas)} project(s); need at least {MIN_PROJECTS}")
    seen = set()
    for p in ideas:
        if gaps and not {s.lower() for s in p.get("skills_demonstrated", [])} & gaps:
            flag("projects", "closes_gap", f"'{p['title']}' does not demonstrate any identified skill gap")
        if p["title"].lower() in seen:
            flag("projects", "unique", f"Duplicate project '{p['title']}'")
        seen.add(p["title"].lower())

    checks = 2 * len(feedback.get("improvements", [])) + len(roadmap.get("skill_gaps", [])) + 2 * len(ideas) + 2
    return {
        "passed": not issues,
        "issues": issues,
        "revise": sorted({i["agent"] for i in issues}),
        "checks_run": checks,
    }


def critique_for(agent: str, result: dict) -> str:
    return "\n".join(f"- [{i['check']}] {i['detail']}" for i in result["issues"] if i["agent"] == agent)


def sanitize(text: str, profile: dict, feedback: dict, roadmap: dict, projects: dict) -> tuple[dict, dict, dict]:
    """Last line of defence: drop any item that would still fail review."""
    have = {s.lower() for s in profile.get("skills", [])}
    feedback = {**feedback,
                "improvements": [i for i in feedback.get("improvements", []) if not i.get("before") or quoted_in_resume(i["before"], text)],
                "keywords_to_add": [k for k in feedback.get("keywords_to_add", []) if k.lower() not in have]}
    roadmap = {**roadmap, "skill_gaps": [s for s in roadmap.get("skill_gaps", []) if s.lower() not in have]}
    gaps = {s.lower() for s in roadmap["skill_gaps"]} | {k.lower() for k in feedback["keywords_to_add"]}
    seen, kept = set(), []
    for p in projects.get("projects", []):
        if p["title"].lower() in seen or (gaps and not {s.lower() for s in p.get("skills_demonstrated", [])} & gaps):
            continue
        seen.add(p["title"].lower())
        kept.append(p)
    return feedback, roadmap, {**projects, "projects": kept}
