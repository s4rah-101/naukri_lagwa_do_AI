"""Deterministic, explainable ATS scoring.

The LLM writes the feedback, but the score itself comes from transparent rules so it
is reproducible and comparable across thousands of resumes (and across LLM outages).
"""
import re

from app.services.skills import ROLE_PROFILES, TECH_FAMILIES, extract_skills, guess_role, role_family, role_profile

ACTION_VERBS = {
    "achieved", "architected", "automated", "boosted", "built", "collaborated", "created", "cut", "delivered",
    "deployed", "designed", "developed", "drove", "engineered", "enhanced", "established", "generated",
    "grew", "implemented", "improved", "increased", "integrated", "launched", "led", "managed", "mentored",
    "migrated", "optimized", "optimised", "orchestrated", "owned", "reduced", "refactored", "resolved",
    "scaled", "shipped", "spearheaded", "streamlined", "trained", "transformed", "analyzed", "analysed",
}
WEAK_PHRASES = ["responsible for", "worked on", "helped with", "involved in", "assisted in", "duties included"]
CLICHES = [
    "hardworking", "hard working", "team player", "go-getter", "self-motivated", "dynamic", "synergy",
    "quick learner", "detail-oriented", "think outside the box", "result-oriented", "passionate",
]
OUTDATED_PERSONAL = [
    "father's name", "fathers name", "mother's name", "marital status", "date of birth", "dob", "religion",
    "nationality", "caste", "declaration", "i hereby declare", "gender",
]
METRIC_RX = re.compile(r"(\d+(?:\.\d+)?\s?(?:%|x|k|m(?![a-z])|lpa|cr|crore|lakh|users|ms|sec|hrs?|hours|million|mn|\+))|(₹|\$|rs\.?)\s?\d", re.I)

ISSUE_LABELS = {
    "missing_summary": "No professional summary",
    "missing_experience": "No experience / internship section",
    "missing_projects": "No projects section",
    "missing_skills": "No dedicated skills section",
    "missing_education": "No education section",
    "low_keyword_match": "Low keyword match with target role/JD",
    "no_metrics": "Achievements not quantified",
    "weak_verbs": "Weak phrasing ('responsible for', 'worked on')",
    "few_action_verbs": "Bullets don't start with action verbs",
    "missing_email": "Email missing",
    "missing_phone": "Phone number missing",
    "missing_linkedin": "LinkedIn profile missing",
    "missing_github": "GitHub / portfolio missing",
    "too_short": "Resume too thin",
    "too_long": "Resume too long",
    "cliches": "Buzzwords and cliches",
    "personal_details": "Outdated personal details (DOB, father's name...)",
    "first_person": "Written in first person (I / my)",
    "long_bullets": "Bullets too long to skim",
}
TECH_ROLES = {r for r in ROLE_PROFILES if role_family(r) in TECH_FAMILIES}  # GitHub matters for these


def parse_job_description(jd: str) -> dict:
    jd = jd or ""
    skills = extract_skills(jd)
    years = [float(y) for y in re.findall(r"(\d{1,2})\s*\+?\s*(?:-\s*\d+\s*)?(?:years?|yrs?)", jd, re.I)]
    title = next((l.strip(" #:-") for l in jd.split("\n") if l.strip()), "")[:80]
    # skills mentioned in "must have / required" lines weigh more
    must = []
    for line in jd.split("\n"):
        if re.search(r"must|required|mandatory|essential|minimum|strong", line, re.I):
            must += extract_skills(line)
    return {
        "title": title,
        "skills": skills,
        "must_have": sorted(set(must)) or skills[: min(6, len(skills))],
        "min_years": min(years) if years else 0.0,
    }


def _issue(code: str, severity: str, detail: str) -> dict:
    return {"code": code, "label": ISSUE_LABELS[code], "severity": severity, "detail": detail}


def score_resume(text: str, profile: dict, target_role: str = "", job_description: str = "") -> dict:
    low = text.lower()
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)
    sections = set(profile.get("sections", []))
    skills = profile.get("skills", [])
    issues: list[dict] = []

    role, rp = role_profile(target_role)
    if not role:
        role = guess_role(skills, text)
        rp = ROLE_PROFILES[role]

    # 1. Sections (20)
    weights = {"experience": 6, "skills": 4, "education": 4, "projects": 4, "summary": 2}
    sec_score = sum(w for s, w in weights.items() if s in sections)
    if "experience" not in sections and "projects" in sections:
        sec_score += 3  # freshers: strong projects compensate for no experience
    for s, sev in [("experience", "high"), ("projects", "medium"), ("skills", "high"), ("education", "medium"), ("summary", "low")]:
        if s not in sections:
            issues.append(_issue(f"missing_{s}", sev, f"ATS parsers look for a clear '{s.title()}' heading."))
    sec_score = min(sec_score, 20)

    # 2. Keywords (30) - against JD if given, else target role profile
    jd = parse_job_description(job_description) if job_description.strip() else None
    if jd and jd["skills"]:
        must, nice = jd["must_have"], [s for s in jd["skills"] if s not in jd["must_have"]]
    else:
        must, nice = rp["core"], rp["bonus"]
    have = set(skills)
    must_hit = [s for s in must if s in have]
    nice_hit = [s for s in nice if s in have]
    must_ratio = len(must_hit) / len(must) if must else 1
    nice_ratio = len(nice_hit) / len(nice) if nice else 1
    kw_score = round(30 * (0.75 * must_ratio + 0.25 * nice_ratio))
    missing = [s for s in must if s not in have] + [s for s in nice if s not in have]
    if must_ratio < 0.6:
        issues.append(_issue("low_keyword_match", "high", f"Only {len(must_hit)}/{len(must)} key skills found: missing {', '.join(missing[:5])}."))

    # 3. Impact / metrics (15)
    bullet_lines = profile.get("experience_bullets", []) + profile.get("project_bullets", [])
    metric_lines = [b for b in bullet_lines if METRIC_RX.search(b)]
    metric_hits = len(METRIC_RX.findall(text))
    impact_score = min(15, metric_hits * 2 + len(metric_lines) * 2)
    if metric_hits < 3:
        issues.append(_issue("no_metrics", "high", f"Only {metric_hits} numbers found. Add %, users, time saved, ₹ impact."))

    # 4. Action verbs & phrasing (10)
    starts = [b.split()[0].lower().strip(",.") for b in bullet_lines if b.split()]
    verb_starts = sum(1 for w in starts if w in ACTION_VERBS)
    verb_ratio = verb_starts / len(starts) if starts else 0
    weak = [p for p in WEAK_PHRASES if p in low]
    verb_score = round(10 * verb_ratio) - min(4, len(weak) * 2)
    if weak:
        issues.append(_issue("weak_verbs", "medium", f"Found: {', '.join(weak)}. Lead with what YOU did and its result."))
    if starts and verb_ratio < 0.5:
        issues.append(_issue("few_action_verbs", "medium", f"{verb_starts}/{len(starts)} bullets start with a strong action verb."))
    verb_score = max(verb_score, 0)

    # 5. Contact & links (10)
    contact_score = 0
    for key, pts, code, sev in [
        ("email", 3, "missing_email", "high"), ("phone", 3, "missing_phone", "high"),
        ("linkedin", 2, "missing_linkedin", "low"), ("github", 2, "missing_github", "low"),
    ]:
        if profile.get(key):
            contact_score += pts
        elif not (code == "missing_github" and role not in TECH_ROLES):
            issues.append(_issue(code, sev, f"Add your {key.title()} in the header."))
    if role not in TECH_ROLES:
        contact_score += 2

    # 6. Format & length (10)
    fmt_score = 10
    if word_count < 200:
        fmt_score -= 5
        issues.append(_issue("too_short", "medium", f"{word_count} words. Aim for 400-800 for a 1-page resume."))
    elif word_count > 1100:
        fmt_score -= 4
        issues.append(_issue("too_long", "medium", f"{word_count} words. Recruiters skim for ~7 seconds; trim to 1-2 pages."))
    personal = [p for p in OUTDATED_PERSONAL if re.search(r"\b" + re.escape(p) + r"\b", low)]
    if personal:
        fmt_score -= 3
        issues.append(_issue("personal_details", "medium", f"Remove: {', '.join(personal[:4])}. Not needed in modern resumes."))
    long_bullets = [b for b in bullet_lines if len(b.split()) > 35]
    if long_bullets:
        fmt_score -= 2
        issues.append(_issue("long_bullets", "low", f"{len(long_bullets)} bullets exceed 35 words."))
    fmt_score = max(fmt_score, 0)

    # 7. Clarity (5)
    clarity = 5
    cliches = [c for c in CLICHES if c in low]
    if cliches:
        clarity -= min(3, len(cliches))
        issues.append(_issue("cliches", "low", f"Found: {', '.join(cliches[:5])}. Show it with proof instead."))
    first_person = len(re.findall(r"\b(i|my|me)\b", low))
    if first_person > 3:
        clarity -= 2
        issues.append(_issue("first_person", "low", f"'I/my' used {first_person} times. Use implied first person."))
    clarity = max(clarity, 0)

    breakdown = {
        "sections": {"score": sec_score, "max": 20},
        "keywords": {"score": kw_score, "max": 30},
        "impact": {"score": impact_score, "max": 15},
        "action_verbs": {"score": verb_score, "max": 10},
        "contact": {"score": contact_score, "max": 10},
        "formatting": {"score": fmt_score, "max": 10},
        "clarity": {"score": clarity, "max": 5},
    }
    total = sum(v["score"] for v in breakdown.values())
    sev_rank = {"high": 0, "medium": 1, "low": 2}
    issues.sort(key=lambda i: sev_rank[i["severity"]])

    return {
        "score": total,
        "verdict": verdict(total),
        "target_role": role,
        "breakdown": breakdown,
        "matched_keywords": must_hit + nice_hit,
        "missing_keywords": missing[:15],
        "issues": issues,
        "stats": {
            "word_count": word_count,
            "bullets": len(bullet_lines),
            "quantified_bullets": len(metric_lines),
            "action_verb_bullets": verb_starts,
            "skills_found": len(skills),
        },
        "jd": jd,
    }


def verdict(score: int) -> dict:
    if score >= 85:
        return {"tier": "pakki", "title": "Interview-ready 🎉", "subtitle": "Even the ATS is impressed. Start applying."}
    if score >= 70:
        return {"tier": "shortlist", "title": "Shortlist-ready 👍", "subtitle": "A solid resume. A little polish and you're there."}
    if score >= 50:
        return {"tier": "mehnat", "title": "Needs some polish 💪", "subtitle": "The base is strong, but the ATS isn't convinced yet."}
    return {"tier": "danger", "title": "Your resume needs work", "subtitle": "Don't worry. The fixes below could double your score."}
