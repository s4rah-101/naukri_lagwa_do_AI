"""Placement Cell analytics: aggregates over every analysed resume and job."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends

from app.database.mongodb import db
from app.security import require_role
from app.services.ats_service import ISSUE_LABELS
from app.services.skills import skill_category

router = APIRouter(prefix="/api/analytics", tags=["analytics"])
BINS = [(0, 39, "<40"), (40, 49, "40s"), (50, 59, "50s"), (60, 69, "60s"), (70, 79, "70s"), (80, 89, "80s"), (90, 100, "90+")]


def _pct(n: int, total: int) -> float:
    return round(100 * n / total, 1) if total else 0.0


@router.get("/overview")
async def overview(include_demo: bool = True, _: dict = Depends(require_role("admin"))):
    analyses = await db.analyses.find()
    jobs = await db.jobs.find()
    users = await db.users.find()
    if not include_demo:
        analyses = [a for a in analyses if not a.get("demo")]
        jobs = [j for j in jobs if not j.get("demo")]

    # every resume seen by the platform: candidate uploads + recruiter screenings
    resumes = [{"profile": a["profile"], "ats": a["ats"], "created_at": a["created_at"], "source": "candidate"} for a in analyses]
    for j in jobs:
        resumes += [{"profile": c["profile"], "ats": c["ats"], "created_at": j["created_at"], "source": "recruiter",
                     "recommendation": c["note"]["recommendation"]} for c in j.get("candidates", [])]
    n = len(resumes)
    scores = [r["ats"]["score"] for r in resumes]

    dist = [{"bucket": label, "count": sum(lo <= s <= hi for s in scores)} for lo, hi, label in BINS]

    by_day = defaultdict(list)
    for r in resumes:
        by_day[r["created_at"][:10]].append(r["ats"]["score"])
    start = (datetime.now(timezone.utc) - timedelta(days=29)).date()
    trend = []
    for i in range(30):
        d = (start + timedelta(days=i)).isoformat()
        vals = by_day.get(d, [])
        trend.append({"date": d, "avg": round(sum(vals) / len(vals), 1) if vals else None, "count": len(vals)})

    supply = Counter(s for r in resumes for s in r["profile"].get("skills", []))
    demand = Counter(s for j in jobs for s in j["jd"]["skills"])
    demand.update(s for a in analyses if a["ats"].get("jd") for s in a["ats"]["jd"]["skills"])
    n_jds = len(jobs) + sum(1 for a in analyses if a["ats"].get("jd"))
    gap = sorted(
        ({"skill": s, "demand": _pct(demand[s], n_jds), "supply": _pct(supply[s], n)} for s in demand),
        key=lambda g: -(g["demand"] - g["supply"]),
    )[:10]

    issue_counts = Counter(code for r in resumes for code in {i["code"] for i in r["ats"]["issues"]})
    weaknesses = [{"code": c, "label": ISSUE_LABELS.get(c, c), "pct": _pct(k, n)} for c, k in issue_counts.most_common(10)]

    dims = defaultdict(list)
    for r in resumes:
        for k, v in r["ats"]["breakdown"].items():
            dims[k].append(100 * v["score"] / v["max"])
    dimensions = [{"dimension": k.replace("_", " ").title(), "avg": round(sum(v) / len(v), 1)} for k, v in dims.items()]

    categories = Counter(skill_category(s) for s in supply.elements())
    roles = Counter(r["ats"]["target_role"] for r in resumes)
    cities = Counter(r["profile"].get("location") or "Unknown" for r in resumes)
    tiers = Counter(r["ats"]["verdict"]["tier"] for r in resumes)
    recs = Counter(r["recommendation"] for r in resumes if r.get("recommendation"))
    personas = Counter(a.get("persona") for a in analyses)

    avg = round(sum(scores) / n, 1) if n else 0
    insights = []
    if n:
        top_w = weaknesses[0] if weaknesses else None
        if top_w:
            insights.append(f"{top_w['pct']}% of resumes have '{top_w['label'].lower()}'. Biggest single fix across the batch.")
        if gap:
            g = gap[0]
            insights.append(f"{g['skill']} is asked in {g['demand']}% of JDs but appears in only {g['supply']}% of resumes. Train or source for it.")
        insights.append(f"{_pct(sum(s >= 70 for s in scores), n)}% of resumes are shortlist-ready (ATS 70+). Average is {avg}.")
        weakest = min(dimensions, key=lambda d: d["avg"])
        insights.append(f"Weakest ATS dimension overall: {weakest['dimension']} (avg {weakest['avg']}%).")
        if personas:
            p, k = personas.most_common(1)[0]
            insights.append(f"Most popular feedback persona: {p.replace('_', ' ').title()} ({k} analyses). People enjoy a little drama 😄")

    return {
        "totals": {
            "resumes": n, "candidate_analyses": len(analyses), "jobs": len(jobs),
            "screened": sum(len(j.get("candidates", [])) for j in jobs), "avg_ats": avg,
            "shortlist_ready_pct": _pct(sum(s >= 70 for s in scores), n),
            "users": dict(Counter(u["role"] for u in users)),
        },
        "score_distribution": dist,
        "trend": trend,
        "top_skills": [{"skill": s, "count": c, "pct": _pct(c, n)} for s, c in supply.most_common(15)],
        "demand_gap": gap,
        "weaknesses": weaknesses,
        "dimensions": dimensions,
        "skill_categories": [{"category": c, "count": k} for c, k in categories.most_common()],
        "roles": [{"role": r, "count": c} for r, c in roles.most_common()],
        "cities": [{"city": c, "count": k} for c, k in cities.most_common(10)],
        "tiers": [{"tier": t, "count": tiers.get(t, 0)} for t in ("pakki", "shortlist", "mehnat", "danger")],
        "recommendations": [{"label": l, "count": recs.get(l, 0)} for l in ("Strong Hire", "Hire", "Maybe", "No Hire")],
        "insights": insights,
    }
