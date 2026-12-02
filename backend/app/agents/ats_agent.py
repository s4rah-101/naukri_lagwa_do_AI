"""ATS Coach Agent: turns the deterministic ATS report into persona feedback + rewrites."""
import json
import re

from pydantic import BaseModel

from app.agents.llm import persona_prompt, structured
from app.models.resume import Improvement, ResumeFeedback
from app.services.ats_service import ACTION_VERBS, METRIC_RX, WEAK_PHRASES
from app.services.persona_tests import focus_order

SYSTEM = """You are the ATS Coach agent of 'Naukri Lagwa Do', an AI recruitment platform for India.
{voice}
You receive a resume, a deterministic ATS report (trust its numbers, do not recompute the score), an optional job
description and retrieved best-practice notes. Ground your advice in the retrieved notes. The 'before' field of each
improvement must quote a real line from the resume (or be empty if something is missing entirely)."""

WEAK_TO_VERB = {
    "responsible for": "Owned", "worked on": "Built", "helped with": "Contributed to", "involved in": "Drove",
    "assisted in": "Supported", "duties included": "Delivered",
}

GERUND_TO_VERB = {
    "making": "Built", "building": "Built", "creating": "Created", "developing": "Developed", "designing": "Designed",
    "handling": "Handled", "managing": "Managed", "writing": "Wrote", "testing": "Tested", "maintaining": "Maintained",
    "implementing": "Implemented", "working": "Delivered", "coordinating": "Coordinated", "analyzing": "Analyzed",
}

# score >= 80 gets praise in the persona's voice, below that a roast
PRAISE = {
    "hr_didi": [
        "Score {score}/100. Honestly, one of the cleaner resumes I've reviewed this week.",
        "{quantified} quantified bullets. This is exactly what hiring managers want to read.",
        "You're ready. Tailor the summary for each job description and start applying.",
    ],
    "mummy": [
        "{score}?! Let me tell the whole family group right now. शाबाश!",
        "{quantified} achievements with numbers? All that hard work, my child!",
        "Now just iron a good shirt for the interview. I'm proud of you.",
    ],
    "sharma_ji": [
        "{score}/100... hmm. My son got about the same. I think. I don't remember.",
        "Fine, fine, {skills} skills. My son had 22, but fine.",
        "Come over tomorrow and guide my son a little. (Don't tell anyone.)",
    ],
    "bhaiya": [
        "{score}/100? That's a referral-worthy resume.",
        "{quantified} bullets with numbers. What more could a recruiter want?",
        "Just tweak the summary for each job and start applying. All the best!",
    ],
}

ROASTS = {
    "hr_didi": [
        "Only {quantified} quantified bullets? Recruiters skim in 7 seconds; numbers are what make them stop.",
        "Your skills list has {skills} skills, but the bullets need to prove them in action.",
        "Score {score}/100. A good foundation. Now let's make it shortlist-worthy.",
    ],
    "mummy": [
        "All those years of education, and only {quantified} numbers on your resume? The milkman's bill has more detail!",
        "No {missing}? The neighbour's daughter has her certificates framed on the wall.",
        "Score {score}? My tea went cold while reading this. Don't worry, बेटा, we'll fix it together.",
    ],
    "sharma_ji": [
        "My son's resume had {missing}. That's why he's at Google. Just saying.",
        "{score}/100? My son scored 98. But you'll get there too. Probably.",
        "Only {quantified} achievements with numbers? My son writes the ROI of his breakfast.",
    ],
    "bhaiya": [
        "{score} is a decent base, but lines like '{weak}' put an ATS to sleep.",
        "Simple: add {missing} and put a number in every bullet. Done.",
        "{skills} skills listed, solid. Now show them off in your projects, not just a list.",
    ],
}

HEADLINES = {
    "hr_didi": {"pakki": "Excellent profile, ready to apply!", "shortlist": "Strong profile with a few quick wins left.", "mehnat": "Promising, but needs sharper impact and keywords.", "danger": "Let's rebuild this step by step. Very fixable."},
    "mummy": {"pakki": "My child! I'm sending sweets to the whole street!", "shortlist": "Good, but a little more effort and then we show Sharma Aunty.", "mehnat": "Is this a resume or a grocery list? Let's fix it.", "danger": "Oh God, what is this? Sit down, I'll teach you."},
    "sharma_ji": {"pakki": "Hmm... fine. Not as good as my son, but fine.", "shortlist": "Not bad. My son got in on his first attempt, but okay.", "mehnat": "My son's school resume was better than this.", "danger": "I'll have to speak to your father about this."},
    "bhaiya": {"pakki": "You're all set. Go apply!", "shortlist": "Solid. Two or three fixes and the offer letter is yours.", "mehnat": "The base is there, the packaging is weak. Let's fix it.", "danger": "Relax, everyone's first resume looks like this. Let's fix it."},
}


LENS_INTRO = {
    "hr_didi": "Read the way a recruiter skims: header, summary and keywords first.",
    "mummy": "Checked for things worth bragging about and for cleanup chores.",
    "sharma_ji": "Compared line by line with my son's resume.",
    "bhaiya": "Read the way I would before referring someone: projects, GitHub and proof of work.",
}


def has_number(text: str) -> bool:
    """Metric units plus plain counts like '1,200 students' or '3 hostels'."""
    return bool(METRIC_RX.search(text) or re.search(r"\d[\d,.]*\s*[a-z%+]", text, re.I))


def polish_bullet(bullet: str) -> str:
    """Heuristic rewrite: strong verb up front, weak phrase removed, metric placeholder appended."""
    text = bullet.strip().rstrip(".")
    low = text.lower()
    for phrase, verb in WEAK_TO_VERB.items():
        if phrase in low:
            rest = text[low.index(phrase) + len(phrase):].strip()
            head, _, tail = rest.partition(" ")
            if head.lower() in GERUND_TO_VERB:  # "responsible for making X" -> "Built X"
                verb, rest = GERUND_TO_VERB[head.lower()], tail
            text = f"{verb} {rest}"
            break
    first = text.split()[0] if text.split() else ""
    rewritten = {v.split()[0] for v in (*WEAK_TO_VERB.values(), *GERUND_TO_VERB.values())}
    if first.lower() not in ACTION_VERBS and first not in rewritten:
        text = f"Built {text[0].lower()}{text[1:]}" if text else text
    if not has_number(text):
        text += ", improving [metric] by [X]% for [N]+ users"
    return text[0].upper() + text[1:] + "."


def _fallback(profile: dict, ats: dict, persona_key: str) -> ResumeFeedback:
    tier = ats["verdict"]["tier"]
    br = ats["breakdown"]
    ratios = {k: v["score"] / v["max"] for k, v in br.items()}
    label = {"sections": "Well-structured sections", "keywords": "Strong keyword coverage for the role",
             "impact": "Achievements backed by numbers", "action_verbs": "Bullets start with strong action verbs",
             "contact": "Complete contact & profile links", "formatting": "Clean length and formatting",
             "clarity": "Clear, cliche-free language"}
    strengths = [label[k] for k, r in sorted(ratios.items(), key=lambda kv: -kv[1]) if r >= 0.7][:4]
    if ats["matched_keywords"]:
        strengths.append(f"Relevant skills: {', '.join(ats['matched_keywords'][:6])}")
    issues = focus_order(persona_key, ats["issues"])
    weaknesses = [f"{i['label']}: {i['detail']}" for i in issues[:5]]

    candidates = [b for b in profile.get("experience_bullets", []) + profile.get("project_bullets", [])
                  if not METRIC_RX.search(b) or any(p in b.lower() for p in WEAK_PHRASES)]
    # each persona rewrites the bullets it cares about first
    if persona_key == "bhaiya":
        candidates.sort(key=lambda b: b not in profile.get("project_bullets", []))
    elif persona_key == "mummy":
        candidates.sort(key=lambda b: not any(p in b.lower() for p in WEAK_PHRASES))
    elif persona_key == "sharma_ji":
        candidates.sort(key=lambda b: bool(METRIC_RX.search(b)))
    improvements = [
        Improvement(section="Experience" if b in profile.get("experience_bullets", []) else "Projects",
                    issue="No measurable impact" if not METRIC_RX.search(b) else "Weak phrasing",
                    before=b, after=polish_bullet(b), why="Action verb + scope + metric is what both ATS and recruiters scan for.")
        for b in candidates[:4]
    ]
    if "summary" not in profile.get("sections", []):
        improvements.append(Improvement(section="Summary", issue="Missing professional summary", before="",
                                        after=_summary(profile, ats), why="The top third of page one decides the 7-second skim."))
    if ats["missing_keywords"]:
        improvements.append(Improvement(section="Skills", issue="Missing role keywords", before="",
                                        after="Add (only if true): " + ", ".join(ats["missing_keywords"][:6]),
                                        why="Recruiters search the ATS using these exact terms."))
    if persona_key == "hr_didi":  # the skim is decided by the header, summary and keywords, so those go first
        improvements.sort(key=lambda i: i.section not in {"Summary", "Skills"})

    weak = next((p for p in WEAK_PHRASES if p in " ".join(candidates).lower()), "no numbers")
    fill = {"score": ats["score"], "quantified": ats["stats"]["quantified_bullets"], "skills": ats["stats"]["skills_found"],
            "missing": ", ".join(ats["missing_keywords"][:2]) or "impact numbers", "weak": weak}
    lines = (PRAISE if ats["score"] >= 80 else ROASTS).get(persona_key, ROASTS["hr_didi"])
    roast = [line.format(**fill) for line in lines]

    return ResumeFeedback(
        headline=HEADLINES.get(persona_key, HEADLINES["hr_didi"])[tier],
        summary=(f"{LENS_INTRO.get(persona_key, LENS_INTRO['hr_didi'])} "
                 f"ATS score {ats['score']}/100 for a {ats['target_role']} profile, "
                 f"{ats['stats']['skills_found']} skills detected, {ats['stats']['quantified_bullets']} of "
                 f"{ats['stats']['bullets']} bullets quantified. Biggest lever: "
                 f"{issues[0]['label'].lower() if issues else 'tailoring to each JD'}."),
        strengths=strengths or ["Resume has a parseable structure"],
        weaknesses=weaknesses or ["No major red flags. Tailor keywords per job description."],
        improvements=improvements,
        keywords_to_add=ats["missing_keywords"][:8],
        roast=roast,
        rewritten_summary=_summary(profile, ats),
    )


def _summary(profile: dict, ats: dict) -> str:
    years = profile.get("years_experience") or 0
    level = f"{years:g}+ years of experience" if years >= 1 else "hands-on project and internship experience"
    skills = ", ".join((ats["matched_keywords"] or profile.get("skills", []))[:4]) or "[core skills]"
    return (f"{ats['target_role']} with {level} in {skills}. Built [project/product] that achieved [measurable result]. "
            f"Looking to drive [impact area] as a {ats['target_role']}.")


async def coach(text: str, profile: dict, ats: dict, persona_key: str, job_description: str, context: str,
                critique: str = "") -> tuple[dict, bool]:
    report = {k: ats[k] for k in ("score", "target_role", "breakdown", "matched_keywords", "missing_keywords", "issues", "stats")}
    user = (f"RETRIEVED BEST PRACTICES:\n{context}\n\nATS REPORT:\n{json.dumps(report)}\n\n"
            f"JOB DESCRIPTION:\n{job_description[:4000] or '(none, use target role)'}\n\nRESUME:\n{text[:10000]}")
    if critique:
        user += f"\n\nA REVIEWER REJECTED YOUR PREVIOUS ANSWER. Fix these problems:\n{critique}"
    result = await structured(ResumeFeedback, SYSTEM.format(voice=persona_prompt(persona_key)), user, temperature=0.7)
    if result:
        return result.model_dump(), True
    return _fallback(profile, ats, persona_key).model_dump(), False


BULLET_SYSTEM = """You rewrite a single resume bullet to be ATS-friendly: strong action verb, what was done,
tech used, measurable result. Never invent facts; use [X] placeholders for unknown numbers. Return 3 variants:
one concise, one impact-heavy, one keyword-rich for the target role."""


class Variants(BaseModel):
    variants: list[str]


async def rewrite_bullet(bullet: str, role: str) -> tuple[list[str], bool]:
    result = await structured(Variants, BULLET_SYSTEM, f"Target role: {role or 'any'}\nBullet: {bullet}", temperature=0.6)
    if result and result.variants:
        return result.variants[:3], True
    base = polish_bullet(bullet)
    concise = re.sub(r", improving \[metric\].*$", ".", base)
    return [concise, base, base.rstrip(".") + f" using [{role or 'relevant'} tech stack]."], False

