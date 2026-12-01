"""Each feedback persona runs its own test on the resume.

The ATS score is shared and objective. On top of it every character judges the resume through a
different lens, with different checks, a different score and a different verdict:

    hr_didi    The 7-second skim     Would a recruiter shortlist this at a glance?
    mummy      The relatives test    Is there anything to brag about, and is the house (resume) clean?
    sharma_ji  The comparison test   Head-to-head against Sharma Ji's son, category by category.
    bhaiya     The referral test     Would a senior forward this to their manager?

Everything here is deterministic so the same resume always gets the same result from the same character.
"""
import re

from app.services.ats_service import CLICHES, METRIC_RX, OUTDATED_PERSONAL, WEAK_PHRASES

URL_RX = re.compile(r"https?://\S+|\b[\w-]+\.(?:vercel\.app|netlify\.app|github\.io|herokuapp\.com|onrender\.com|streamlit\.app)\b", re.I)
CODING_PROFILE_RX = re.compile(r"\b(leetcode|codeforces|codechef|hackerrank|hackerearth|kaggle|geeksforgeeks|gfg)\b", re.I)


def _check(label: str, passed: bool, detail: str, weight: int = 0) -> dict:
    return {"label": label, "passed": bool(passed), "detail": detail, "weight": weight}


def _weighted(checks: list[dict]) -> int:
    total = sum(c["weight"] for c in checks) or 1
    return round(100 * sum(c["weight"] for c in checks if c["passed"]) / total)


def _verdict(score: int, bands: list[tuple[int, str, str]]) -> dict:
    for floor, label, tone in bands:
        if score >= floor:
            return {"label": label, "tone": tone}
    return {"label": bands[-1][1], "tone": bands[-1][2]}


def _bullets(profile: dict) -> list[str]:
    return profile.get("experience_bullets", []) + profile.get("project_bullets", [])


def _keyword_ratio(ats: dict) -> float:
    kw = ats["breakdown"]["keywords"]
    return kw["score"] / kw["max"]


# ------------------------------------------------------------------ HR Professional

def skim_test(text: str, profile: dict, ats: dict) -> dict:
    low = text.lower()
    words = ats["stats"]["word_count"]
    personal = [p for p in OUTDATED_PERSONAL if re.search(r"\b" + re.escape(p) + r"\b", low)]
    cliches = [c for c in CLICHES if c in low]
    long_bullets = [b for b in _bullets(profile) if len(b.split()) > 35]
    sections = set(profile.get("sections", []))
    checks = [
        _check("Can I call you?", profile.get("email") and profile.get("phone"),
               "Email and phone are right in the header." if profile.get("email") and profile.get("phone")
               else "I couldn't find both an email and a phone number. I'd move on to the next resume.", 15),
        _check("LinkedIn in the header", profile.get("linkedin"),
               "Good, I can verify your history in one click." if profile.get("linkedin")
               else "No LinkedIn. Most recruiters check it before calling.", 10),
        _check("Summary at the top", "summary" in sections,
               "A summary tells me who you are before I scroll." if "summary" in sections
               else "No summary, so I have to work out who you are from the bullets. Recruiters won't.", 15),
        _check("Right keywords visible", _keyword_ratio(ats) >= 0.6,
               f"I can see {', '.join(ats['matched_keywords'][:4]) or 'the role skills'} quickly." if _keyword_ratio(ats) >= 0.6
               else f"I searched for {', '.join(ats['missing_keywords'][:3]) or 'the role keywords'} and didn't find them.", 15),
        _check("1 to 2 pages", 200 <= words <= 1100,
               f"{words} words, a comfortable length." if 200 <= words <= 1100
               else f"{words} words. {'Too thin to judge.' if words < 200 else 'Too long to skim; trim it.'}", 15),
        _check("No personal details", not personal,
               "No DOB, religion or family details. Professional." if not personal
               else f"Please remove {', '.join(personal[:3])}. It reads as outdated.", 10),
        _check("Skimmable bullets", not long_bullets,
               "Bullets are short enough to scan." if not long_bullets
               else f"{len(long_bullets)} bullet(s) run past 35 words. I'll skip them.", 10),
        _check("No buzzwords", not cliches,
               "No filler words. Every line says something." if not cliches
               else f"'{cliches[0]}' tells me nothing. Show it with an example.", 10),
    ]
    score = _weighted(checks)
    first_bullet = next(iter(_bullets(profile)), "")
    return {
        "kind": "skim",
        "title": "The 7-second skim",
        "question": "Would a recruiter shortlist this at a glance?",
        "score": score,
        "verdict": _verdict(score, [(80, "Shortlist", "good"), (55, "Maybe pile", "warn"), (0, "Not shortlisted", "bad")]),
        "checks": checks,
        "seen": {
            "name": profile.get("name", ""),
            "headline": profile.get("headline", "") or ats["target_role"],
            "top_skills": (ats["matched_keywords"] or profile.get("skills", []))[:5],
            "first_bullet": first_bullet,
        },
    }


# ------------------------------------------------------------------ Mom Mode

def relatives_test(text: str, profile: dict, ats: dict) -> dict:
    low = text.lower()
    sections = set(profile.get("sections", []))
    brag = [b for b in _bullets(profile) if METRIC_RX.search(b)][:5]
    personal = [p for p in OUTDATED_PERSONAL if re.search(r"\b" + re.escape(p) + r"\b", low)]
    cliches = [c for c in CLICHES if c in low]
    weak = [p for p in WEAK_PHRASES if p in low]
    first_person = len(re.findall(r"\b(i|my|me)\b", low))
    chores = [
        _check("Take out the personal details", not personal,
               "Clean. No DOB or father's name lying around." if not personal
               else f"Why is {personal[0]} on a resume? This isn't a marriage biodata!"),
        _check("Sweep away the buzzwords", not cliches,
               "No 'hardworking team player' nonsense. Good." if not cliches
               else f"'{cliches[0]}'? Everyone writes that. Tell them what you actually DID."),
        _check("Stop saying 'responsible for'", not weak,
               "Every line says what you did. Proud of you." if not weak
               else f"'{weak[0]}'... Were you responsible, or did you actually do it? Say it properly."),
        _check("Less 'I, I, I'", first_person <= 3,
               "No 'I' everywhere. Very professional." if first_person <= 3
               else f"'I' or 'my' {first_person} times. Humble people don't need to say 'I' so much."),
        _check("Education where everyone can see it", "education" in sections,
               "Degree is clearly there. All those fees were worth it." if "education" in sections
               else "Where is your education? After all the fees we paid?!"),
        _check("Certificates and awards", bool(sections & {"certifications", "achievements"}),
               "Certificates are listed. Put them in a frame too." if sections & {"certifications", "achievements"}
               else "No certificates or awards at all? The neighbour's daughter has three framed on the wall."),
    ]
    done = sum(c["passed"] for c in chores)
    score = round(40 * min(1, len(brag) / 4) + 60 * done / len(chores))
    return {
        "kind": "relatives",
        "title": "The relatives test",
        "question": "Can I show this resume to the whole family?",
        "score": score,
        "verdict": _verdict(score, [(80, "Showing it at the wedding", "good"), (55, "Only to close family", "warn"),
                                    (0, "Hiding it from the relatives", "bad")]),
        "checks": chores,
        "brag": brag,
        "brag_needed": 4,
    }


# ------------------------------------------------------------------ Sharma Ji

SON = "Bunty"


def comparison_test(text: str, profile: dict, ats: dict, benchmark: int = 88) -> dict:
    bullets = _bullets(profile)
    quantified = ats["stats"]["quantified_bullets"]
    verb_pct = round(100 * ats["stats"]["action_verb_bullets"] / len(bullets)) if bullets else 0
    kw_pct = round(100 * _keyword_ratio(ats))
    links = sum(bool(profile.get(k)) for k in ("linkedin", "github"))
    projects = len(profile.get("project_bullets", []))
    rows = [
        ("ATS score", ats["score"], benchmark, "", "He scored {son}. On the first try. Without coaching."),
        ("Role keyword coverage", kw_pct, 90, "%", "His resume had every keyword. The ATS fell in love with him."),
        ("Achievements with numbers", quantified, 6, "", "He writes the ROI of his breakfast. Numbers everywhere."),
        ("Bullets starting with action verbs", verb_pct, 80, "%", "'Led', 'Built', 'Shipped'. Never 'responsible for'."),
        ("Project bullets", projects, 6, "", "Three projects, two hackathon wins. I've told you before."),
        ("LinkedIn + GitHub links", links, 2, "/2", "Both links, and 500+ connections on LinkedIn."),
    ]
    out = []
    for label, you, son, unit, brag in rows:
        winner = "you" if you > son else "son" if you < son else "tie"
        line = ("Hmm. Fine. You win this one. Don't tell him." if winner == "you"
                else "Same as my son. Interesting. Very interesting." if winner == "tie"
                else brag.format(son=son))
        out.append({"label": label, "you": you, "son": son, "unit": unit, "winner": winner, "comment": line})
    won = sum(r["winner"] == "you" for r in out) + 0.5 * sum(r["winner"] == "tie" for r in out)
    score = round(100 * won / len(out))
    return {
        "kind": "comparison",
        "title": "The comparison test",
        "question": f"Are you better than my son {SON}?",
        "son": SON,
        "score": score,
        "verdict": _verdict(score, [(67, "Better than my son (don't tell him)", "good"), (34, "Almost as good as my son", "warn"),
                                    (0, "My son is still ahead", "bad")]),
        "rows": out,
        "tally": {"you": sum(r["winner"] == "you" for r in out), "son": sum(r["winner"] == "son" for r in out),
                  "tie": sum(r["winner"] == "tie" for r in out)},
    }


# ------------------------------------------------------------------ Senior Mentor

def referral_test(text: str, profile: dict, ats: dict) -> dict:
    sections = set(profile.get("sections", []))
    project_bullets = profile.get("project_bullets", [])
    skills = profile.get("skills", [])
    stack_bullets = [b for b in project_bullets if any(s.lower() in b.lower() for s in skills)]
    has_live = any(not re.search(r"linkedin\.com|github\.com", u, re.I) for u in URL_RX.findall(text))
    coding = CODING_PROFILE_RX.search(text)
    has_exp = "experience" in sections
    checks = [
        _check("GitHub link", profile.get("github"),
               "GitHub is there. The first thing my manager will open." if profile.get("github")
               else "No GitHub? My manager will ask 'where's the code?' first thing.", 15),
        _check("3+ project bullets", len(project_bullets) >= 3,
               f"{len(project_bullets)} project bullets. Enough to talk about in the interview." if len(project_bullets) >= 3
               else "Too few project details. Projects are your experience when you're early in your career.", 15),
        _check("Projects name the tech stack", project_bullets and len(stack_bullets) >= len(project_bullets) / 2,
               "Your project lines say what you built it WITH. That's what interviewers grill you on." if project_bullets and len(stack_bullets) >= len(project_bullets) / 2
               else "Your project lines don't say which tech you used. Add '(React, Node, MongoDB)' at the end.", 15),
        _check("Live demo link", has_live,
               "There's a live link. A deployed project beats ten tutorials." if has_live
               else "Nothing deployed. Put one project on Vercel or Render and add the link. It takes 20 minutes.", 10),
        _check("Coding profile", coding,
               f"{coding.group(0).title()} profile listed. Helps you clear the online assessment round." if coding
               else "No LeetCode or Codeforces link. Product companies look for one at the OA stage.", 10),
        _check("Internship or work experience", has_exp,
               "You have real experience. Lead with it." if has_exp
               else "No internship yet. Try open source or a startup internship. Even 2 months counts.", 15),
        _check("Core skills for the role", _keyword_ratio(ats) >= 0.6,
               f"You cover the core stack for {ats['target_role']}." if _keyword_ratio(ats) >= 0.6
               else f"Missing core skills for {ats['target_role']}: {', '.join(ats['missing_keywords'][:3])}.", 20),
    ]
    score = _weighted(checks)
    hacks = {
        "GitHub link": ("Pin your 3 best repos and add a README with screenshots", "15 min"),
        "3+ project bullets": ("Write 2-3 bullets per project: what, how, result", "30 min"),
        "Projects name the tech stack": ("End every project bullet with the stack in brackets", "10 min"),
        "Live demo link": ("Deploy one project on Vercel/Render and link it", "20 min"),
        "Coding profile": ("Solve 50 LeetCode easies and link the profile", "2 weeks"),
        "Internship or work experience": ("Make 3 good open-source PRs and list them as experience", "1 month"),
        "Core skills for the role": (f"Learn {', '.join(ats['missing_keywords'][:2]) or 'the missing core skill'} through one small project", "2-3 weeks"),
    }
    return {
        "kind": "referral",
        "title": "The referral test",
        "question": "Would I forward this to my manager?",
        "score": score,
        "verdict": _verdict(score, [(75, "Referral pakka, sending it", "good"), (50, "Fix 2 things, then I'll refer", "warn"),
                                    (0, "Not yet. Build a bit more first", "bad")]),
        "checks": checks,
        "hacks": [{"tip": hacks[c["label"]][0], "time": hacks[c["label"]][1]} for c in checks if not c["passed"]][:4],
    }


def run(persona: str, text: str, profile: dict, ats: dict, benchmark: int = 88) -> dict:
    if persona == "mummy":
        result = relatives_test(text, profile, ats)
    elif persona == "sharma_ji":
        result = comparison_test(text, profile, ats, benchmark)
    elif persona == "bhaiya":
        result = referral_test(text, profile, ats)
    else:
        result = skim_test(text, profile, ats)
    return {"persona": persona if persona in {"mummy", "sharma_ji", "bhaiya"} else "hr_didi", **result}


# Issue codes each persona cares about most, used to order the coach's weaknesses and fixes.
FOCUS = {
    "hr_didi": ["missing_summary", "missing_email", "missing_phone", "missing_linkedin", "too_long", "too_short",
                "personal_details", "long_bullets", "low_keyword_match", "cliches"],
    "mummy": ["personal_details", "cliches", "first_person", "weak_verbs", "no_metrics", "missing_education"],
    "sharma_ji": ["low_keyword_match", "no_metrics", "few_action_verbs", "missing_github", "missing_projects"],
    "bhaiya": ["missing_github", "missing_projects", "missing_experience", "low_keyword_match", "no_metrics"],
}


def focus_order(persona: str, issues: list[dict]) -> list[dict]:
    order = FOCUS.get(persona, FOCUS["hr_didi"])
    return sorted(issues, key=lambda i: order.index(i["code"]) if i["code"] in order else len(order))
