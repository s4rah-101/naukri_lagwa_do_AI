"""Ideal Resume Agent: rebuilds the candidate's own resume with every fix from the report applied.

Deterministic on purpose: it only reuses what the candidate wrote plus the (reviewer-sanitised) rewrites,
summary, keywords and project ideas the other agents produced, so it can never invent an employer, degree or
number. Unknown facts stay as [placeholders] the candidate fills in.
"""
import re

from app.agents.ats_agent import has_number as _has_number, polish_bullet
from app.services.ats_service import ACTION_VERBS, CLICHES, OUTDATED_PERSONAL, TECH_ROLES, WEAK_PHRASES
from app.services.resume_parser import BULLET_MARKS, DATE_RANGE_RX, split_sections
from app.services.skills import role_profile

# headings whose content should not be carried into a modern resume
DROP_HEADINGS = {
    "hobbies", "hobbies interests", "hobbies & interests", "interests", "personal details", "personal information",
    "personal profile", "personal data", "declaration", "languages known", "strengths", "references",
}
FIRST_PERSON_RX = re.compile(r"^\s*(i|my)\s+", re.I)

FORMAT_TIPS = [
    "Keep it to one page if you have under 3 years of experience; two pages at most after that.",
    "Use one simple column, standard headings and a common font (Calibri, Arial) at 10.5-12 pt so every ATS can read it.",
    "Write dates the same way everywhere (e.g. 'Jun 2024 - Present') and right-align them.",
    "Export to PDF and name the file 'Firstname_Lastname_Role.pdf'.",
    "Tailor the summary and skills to each job description before you apply.",
]


def _clean_heading(line: str) -> str:
    return re.sub(r"[^a-z& ]", "", line.lower()).strip()


def _cut_junk(block: str) -> str:
    """Stop a section at the first outdated heading (Hobbies, Personal Details...) or personal-detail line."""
    keep = []
    for line in block.split("\n"):
        low = line.lower()
        if _clean_heading(line) in DROP_HEADINGS or any(p in low for p in OUTDATED_PERSONAL):
            break
        keep.append(line)
    return "\n".join(keep).strip()


def _is_marked(line: str) -> bool:
    return bool(line) and line[0] in BULLET_MARKS.strip()


def _entries(block: str) -> list[dict]:
    """Group a section into {heading, bullets}. Lines with bullet markers (or full sentences when the section
    uses no markers) are bullets; anything else, like 'SDE Intern | Acme | Jun 2024 - Aug 2024', starts a new entry."""
    lines = [l.strip() for l in block.split("\n") if l.strip()]
    marked = any(_is_marked(l) for l in lines)
    entries: list[dict] = []
    for line in lines:
        if marked:
            is_bullet = _is_marked(line)
        else:
            is_bullet = len(line.split()) >= 6 and " | " not in line and not DATE_RANGE_RX.search(line)
        if is_bullet:
            if not entries:
                entries.append({"heading": "", "bullets": []})
            entries[-1]["bullets"].append(line.strip(BULLET_MARKS))
        else:
            entries.append({"heading": line, "bullets": []})
    return [e for e in entries if e["heading"] or e["bullets"]]


def _needs_polish(bullet: str) -> bool:
    low = bullet.lower()
    first = (bullet.split() or [""])[0].lower().strip(",.")
    return (not _has_number(bullet) or any(p in low for p in WEAK_PHRASES)
            or first not in ACTION_VERBS or bool(FIRST_PERSON_RX.match(bullet)))


def _norm(s: str) -> str:
    return re.sub(r"\W+", " ", s.lower()).strip()


def _rewrite(bullet: str, rewrites: dict[str, str]) -> dict:
    """Use the coach's (reviewed) rewrite when there is one, otherwise the same heuristic the coach uses."""
    original = bullet.strip()
    after = rewrites.get(_norm(original))
    if not after and _needs_polish(original):
        after = polish_bullet(FIRST_PERSON_RX.sub("", original))
    if after and _norm(after) != _norm(original):
        return {"text": after, "original": original, "changed": True}
    return {"text": original, "original": original, "changed": False}


def _skill_groups(profile: dict, ats: dict, keywords_to_add: list[str]) -> list[dict]:
    role, rp = role_profile(ats["target_role"])
    have = profile.get("skills", [])
    have_low = {s.lower() for s in have}
    core = [s for s in rp.get("core", []) if s.lower() in have_low]
    bonus = [s for s in rp.get("bonus", []) if s.lower() in have_low]
    used = {s.lower() for s in core + bonus}
    other = [s for s in have if s.lower() not in used and s.lower() not in {"ms office"}]
    groups = []
    if core:
        groups.append({"label": f"Core for {role or ats['target_role']}", "items": core, "suggested": False})
    if bonus:
        groups.append({"label": "Also relevant", "items": bonus, "suggested": False})
    if other:
        groups.append({"label": "Other skills", "items": other[:12], "suggested": False})
    if not groups:
        groups.append({"label": "Skills", "items": ["[List the tools and skills you actually use]"], "suggested": True})
    missing = [k for k in keywords_to_add if k.lower() not in have_low][:6]
    if missing:
        groups.append({"label": "Add once you can prove them", "items": missing, "suggested": True})
    return groups


def build(text: str, profile: dict, ats: dict, feedback: dict, projects: dict | None = None,
          roadmap: dict | None = None) -> dict:
    projects, roadmap = projects or {}, roadmap or {}
    role = ats["target_role"]
    sections = {k: _cut_junk(v) for k, v in split_sections(text).items() if k != "header"}
    low_text = text.lower()
    rewrites = {_norm(i["before"]): i["after"] for i in feedback.get("improvements", []) if i.get("before")}
    changes: list[dict] = []
    fresher = (profile.get("years_experience") or 0) < 1

    # ---------- header
    matched = (ats.get("matched_keywords") or profile.get("skills", []))[:3]
    headline = role + (f" | {' · '.join(matched)}" if matched else "")
    contact, placeholders = [], []
    for key, placeholder in [("email", "[your.name@email.com]"), ("phone", "[+91 98XXXXXXXX]"), ("location", "[City]"),
                             ("linkedin", "[linkedin.com/in/your-name]"), ("github", "[github.com/your-username]")]:
        if key == "github" and role not in TECH_ROLES and not profile.get("github"):
            continue
        if profile.get(key):
            contact.append(profile[key])
        else:
            contact.append(placeholder)
            placeholders.append(key)
    if placeholders:
        changes.append({"section": "Header", "what": f"Added slots for {', '.join(placeholders)}",
                        "why": "Recruiters look for these first; a missing link can cost the shortlist."})
    changes.append({"section": "Header", "what": f"Added a one-line headline: '{headline}'",
                    "why": "Tells the recruiter which role you want before they read anything else."})

    # ---------- summary
    summary = feedback.get("rewritten_summary") or ""
    had_summary = "summary" in profile.get("sections", [])
    old_summary = sections.get("summary", "")
    if summary:
        what = "Rewrote the summary" if had_summary else "Added a professional summary"
        if re.search(r"^\s*(career\s+)?objective\b", text, re.I | re.M):
            what = "Replaced the career objective with a role-focused summary"
        cliches = [c for c in CLICHES if c in old_summary.lower()]
        why = "Says what you do, with what skills and what result, in under 3 lines."
        if cliches:
            why += f" Drops buzzwords like '{cliches[0]}'."
        changes.append({"section": "Summary", "what": what, "why": why})

    # ---------- skills
    skill_groups = _skill_groups(profile, ats, feedback.get("keywords_to_add") or ats.get("missing_keywords", []))
    changes.append({"section": "Skills", "what": f"Grouped skills with the ones {role} roles ask for first",
                    "why": "ATS filters and recruiters search for these exact terms."})
    if any(g["suggested"] for g in skill_groups):
        changes.append({"section": "Skills", "what": "Listed the missing role keywords separately",
                        "why": "Add each one only after a project, course or job on your resume backs it up."})

    # ---------- experience / projects
    def build_entries(key: str) -> list[dict]:
        out = []
        for e in _entries(sections.get(key, "")):
            out.append({"heading": e["heading"], "bullets": [_rewrite(b, rewrites) for b in e["bullets"]], "suggested": False})
        return out

    experience = build_entries("experience")
    project_entries = build_entries("projects")
    for title, entries in (("Experience", experience), ("Projects", project_entries)):
        n = sum(b["changed"] for e in entries for b in e["bullets"])
        if n:
            changes.append({"section": title, "what": f"Rewrote {n} bullet{'s' if n > 1 else ''} as action verb + what + result",
                            "why": "Replace every [X] with your real number; quantified bullets are what make recruiters stop."})

    ideas = projects.get("projects", [])
    if ideas:
        p = ideas[0]
        project_entries.append({
            "heading": f"{p['title']} | {', '.join(p.get('skills_demonstrated', [])[:4])}",
            "bullets": [{"text": p["resume_bullet"], "original": "", "changed": True}],
            "suggested": True,
        })
        changes.append({"section": "Projects", "what": f"Reserved a slot for '{p['title']}' (from the Projects tab)",
                        "why": f"{p['why_it_helps']} Add it only after you have built it."})
    if not experience:
        experience.append({"heading": "[Role] | [Company] | [Mon YYYY - Mon YYYY]",
                           "bullets": [{"text": "[Action verb] [what you did] using [tools], resulting in [X]% [improvement].",
                                        "original": "", "changed": True}], "suggested": True})
        changes.append({"section": "Experience", "what": "Added an internship / experience template",
                        "why": "Even a short internship, freelance gig or college role shows real-world work."})

    # ---------- education, certifications, achievements
    edu = [l.strip(BULLET_MARKS) for l in sections.get("education", "").split("\n") if l.strip()]
    if not edu:
        edu = ["[Degree, Branch] | [College] | [Year] | [CGPA / %]"]
        changes.append({"section": "Education", "what": "Added an education line", "why": "Every ATS expects this section."})
    certs = [l.strip(BULLET_MARKS) for l in sections.get("certifications", "").split("\n") if l.strip()]
    cert_suggested = False
    gaps = roadmap.get("skill_gaps") or ats.get("missing_keywords", [])
    if not certs and gaps and fresher:
        certs, cert_suggested = [f"[Certification or course in {gaps[0]}, once completed]"], True
    achievements = [l.strip(BULLET_MARKS) for l in sections.get("achievements", "").split("\n") if l.strip()]

    # ---------- removed
    removed = []
    if any(p in low_text for p in OUTDATED_PERSONAL if p not in ("declaration", "i hereby declare")):
        removed.append("Personal details (date of birth, father's name, marital status, gender)")
    if "declaration" in low_text or "i hereby declare" in low_text:
        removed.append("The declaration at the end")
    if re.search(r"^\s*hobbies|^\s*interests", low_text, re.M):
        removed.append("Hobbies (keep only ones that show a relevant skill)")
    if "ms office" in {s.lower() for s in profile.get("skills", [])}:
        removed.append("'MS Office' from the skills list (assumed for every candidate)")
    if removed:
        changes.append({"section": "Cleanup", "what": "Removed " + "; ".join(r.split(" (")[0].lower() for r in removed),
                        "why": "Takes up space, adds bias risk and is no longer expected on Indian resumes."})

    # ---------- assemble in the order recruiters expect for this level
    blocks = {
        "summary": {"title": "Professional Summary", "kind": "text", "text": summary or "[2-3 lines: role, skills, one result]"},
        "skills": {"title": "Skills", "kind": "skills", "groups": skill_groups},
        "experience": {"title": "Internships & Experience" if fresher else "Experience", "kind": "entries", "entries": experience},
        "projects": {"title": "Projects", "kind": "entries", "entries": project_entries},
        "education": {"title": "Education", "kind": "lines", "lines": [{"text": l, "suggested": False} for l in edu]},
        "certifications": {"title": "Certifications", "kind": "lines",
                           "lines": [{"text": c, "suggested": cert_suggested} for c in certs]},
        "achievements": {"title": "Achievements & Responsibilities", "kind": "lines",
                         "lines": [{"text": a, "suggested": False} for a in achievements]},
    }
    order = (["summary", "education", "skills", "projects", "experience", "certifications", "achievements"] if fresher
             else ["summary", "skills", "experience", "projects", "education", "certifications", "achievements"])
    out_sections = [blocks[k] for k in order
                    if blocks[k].get("entries") or blocks[k].get("lines") or blocks[k]["kind"] in ("text", "skills")]
    changes.append({"section": "Layout", "what": "Ordered sections as " + " → ".join(s["title"] for s in out_sections[:4]) + " …",
                    "why": ("Freshers lead with education and projects." if fresher
                            else "Experienced candidates lead with skills and work history.")})

    header = {"name": profile.get("name") or "[Your Name]", "headline": headline, "contact": contact}
    return {"target_role": role, "header": header, "sections": out_sections, "changes": changes,
            "removed": removed, "tips": FORMAT_TIPS, "plain_text": to_text(header, out_sections)}


def to_text(header: dict, sections: list[dict]) -> str:
    lines = [header["name"].upper(), header["headline"], " | ".join(header["contact"]), ""]
    for s in sections:
        lines.append(s["title"].upper())
        if s["kind"] == "text":
            lines.append(s["text"])
        elif s["kind"] == "skills":
            lines += [f"{g['label']}: {', '.join(g['items'])}" for g in s["groups"]]
        elif s["kind"] == "entries":
            for e in s["entries"]:
                if e["heading"]:
                    lines.append(e["heading"])
                lines += [f"• {b['text']}" for b in e["bullets"]]
        else:
            lines += [l["text"] for l in s["lines"]]
        lines.append("")
    return "\n".join(lines).strip() + "\n"
