"""Synthesizer Agent: merges every specialist's output into one prioritised action plan (overall recommendations)."""
import json

from app.agents.llm import GUARDRAILS, structured
from app.models.resume import ActionItem, ActionPlan

SYSTEM = f"""You are the Synthesizer agent of 'Naukri Lagwa Do'. Several specialist agents have analysed one resume.
Combine their findings into ONE prioritised plan. Rank by impact-per-effort for getting shortlisted for the target
role: quick resume fixes with high impact first, then the most important skill gap, then the project that best closes
it, then application strategy. Do not introduce advice that is not supported by the specialist findings. Be specific
to this candidate: name their actual sections, skills and projects. {GUARDRAILS}"""

SEV_IMPACT = {"high": "High", "medium": "Medium", "low": "Low"}


def _fallback(ats: dict, feedback: dict, roadmap: dict, projects: dict) -> ActionPlan:
    items: list[dict] = []
    for issue in ats["issues"][:3]:
        items.append(dict(category="Resume", title=f"Fix: {issue['label']}", detail=issue["detail"],
                          effort="Low", impact=SEV_IMPACT[issue["severity"]]))
    gaps = roadmap.get("skill_gaps", [])
    if gaps:
        items.append(dict(category="Skill", title=f"Learn {', '.join(gaps[:2])}",
                          detail=f"Highest-priority gaps for {roadmap['target_role']}; follow Month 1-3 of your roadmap.",
                          effort="High", impact="High"))
    ideas = projects.get("projects", [])
    if ideas:
        p = ideas[0]
        items.append(dict(category="Project", title=f"Build: {p['title']}", detail=p["why_it_helps"],
                          effort="Medium" if p["difficulty"] != "Advanced" else "High", impact="High"))
    if feedback.get("keywords_to_add"):
        items.append(dict(category="Application", title="Tailor keywords for every application",
                          detail="Mirror each job description's wording for skills you already have. Add "
                                 + ", ".join(feedback["keywords_to_add"][:4])
                                 + " only once a project or role on your resume backs them up.",
                          effort="Low", impact="Medium"))
    rank = {"High": 0, "Medium": 1, "Low": 2}
    items.sort(key=lambda i: (rank[i["impact"]] - (i["effort"] == "Low"), rank[i["effort"]]))
    tier = ats["verdict"]["tier"]
    outlook = {"pakki": "is ready to apply", "shortlist": "is close to shortlist-ready",
               "mehnat": "has a solid base but needs work", "danger": "needs a rebuild before applying"}[tier]
    quick = [i["title"] for i in items if i["effort"] == "Low"][:2]
    return ActionPlan(
        verdict=(f"At {ats['score']}/100 ATS and {roadmap.get('readiness', 0)}% role readiness, this {ats['target_role']} profile "
                 f"{outlook}. The fastest wins are on the resume itself; the biggest long-term lever is "
                 f"{'closing the ' + gaps[0] + ' gap' if gaps else 'deeper project impact'}."),
        top_actions=[ActionItem(priority=n, **i) for n, i in enumerate(items, 1)],
        this_week=quick + ["Apply the top rewrite from the Fixes tab and re-run the analysis"],
    )


async def synthesize(ats: dict, feedback: dict, roadmap: dict, projects: dict, review: dict) -> tuple[dict, bool]:
    findings = {
        "ats": {k: ats[k] for k in ("score", "target_role", "verdict", "issues", "missing_keywords")},
        "coach": {k: feedback.get(k) for k in ("summary", "strengths", "weaknesses", "keywords_to_add")},
        "coach_top_rewrites": [i["after"] for i in feedback.get("improvements", [])[:3]],
        "roadmap": {k: roadmap.get(k) for k in ("readiness", "skill_gaps", "current_level")},
        "projects": [{k: p[k] for k in ("title", "why_it_helps", "difficulty", "timeline")} for p in projects.get("projects", [])],
        "quality_review": {"passed": review.get("passed"), "issues": review.get("issues", [])},
    }
    result = await structured(ActionPlan, SYSTEM, f"SPECIALIST FINDINGS:\n{json.dumps(findings)}", temperature=0.3)
    if result and result.top_actions:
        return result.model_dump(), True
    return _fallback(ats, feedback, roadmap, projects).model_dump(), False
