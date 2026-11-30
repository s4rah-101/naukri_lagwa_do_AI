"""Career Roadmap Agent: skill-gap analysis -> phased 6-month plan."""
from app.agents.llm import GUARDRAILS, structured
from app.models.resume import CareerRoadmap, Milestone
from app.services.skills import ROLE_PROFILES, role_profile

SYSTEM = f"""You are the Career Roadmap agent of 'Naukri Lagwa Do'. Build a realistic 6-month roadmap for an
Indian candidate from their current profile to the target role, grounded in the retrieved roadmap notes.
Only recommend real, well-known resources. Salary figures must be rough LPA ranges with a clear caveat that
they vary by company tier and city. {GUARDRAILS}"""

RESOURCES = {
    "JavaScript": "javascript.info", "TypeScript": "TypeScript Handbook (typescriptlang.org)", "React": "react.dev official docs",
    "Next.js": "nextjs.org/learn", "HTML": "MDN Web Docs", "CSS": "MDN Web Docs + CSS-Tricks Flexbox/Grid guides",
    "Node.js": "nodejs.org docs + roadmap.sh/nodejs", "Python": "docs.python.org tutorial", "Java": "dev.java learning path",
    "SQL": "SQLBolt + LeetCode SQL 50", "Data Structures & Algorithms": "Striver's A2Z DSA sheet / NeetCode 150",
    "System Design": "roadmap.sh/system-design + 'Designing Data-Intensive Applications'", "Docker": "docs.docker.com Get Started",
    "Kubernetes": "kubernetes.io tutorials", "AWS": "AWS Skill Builder (free tier)", "Machine Learning": "Andrew Ng's ML Specialization (Coursera, audit)",
    "Deep Learning": "fast.ai Practical Deep Learning", "PyTorch": "pytorch.org tutorials", "Generative AI": "Hugging Face LLM course",
    "LangChain": "LangChain / LangGraph official docs", "RAG": "LangChain RAG tutorial + Chroma docs", "Statistics": "StatQuest (YouTube) + NPTEL Statistics",
    "Pandas": "pandas.pydata.org getting started", "Power BI": "Microsoft Learn Power BI path", "Excel": "Microsoft Learn Excel + Chandoo.org",
    "Git": "learngitbranching.js.org", "CI/CD": "GitHub Actions docs", "Linux": "linuxjourney.com", "Kotlin": "developer.android.com Kotlin courses",
    "Android": "developer.android.com Compose basics", "Selenium": "selenium.dev docs", "Agile": "Atlassian Agile Coach",
    "REST APIs": "roadmap.sh/api-design", "Spring Boot": "spring.io guides", "FastAPI": "fastapi.tiangolo.com tutorial",
}

SALARY = {  # indicative only
    "fresher": "~3.5-8 LPA at service companies, ~8-20 LPA at product companies/startups",
    "junior": "~6-15 LPA depending on company tier and city",
    "mid": "~15-35 LPA at product companies; lower at services",
    "senior": "~30-60+ LPA at product companies / GCCs",
}

COMPANIES = {
    "fresher": ["Mass recruiters via off-campus drives (TCS NQT, Infosys, Wipro, Accenture)", "Early-stage startups (Wellfound, Cutshort)", "Internship-to-PPO programs at product companies"],
    "junior": ["Funded startups (Series A-C)", "Global Capability Centres in Bengaluru/Hyderabad/Pune", "Mid-size product companies"],
    "mid": ["Product companies and unicorns", "GCCs of global MNCs", "Big tech (with DSA + system design prep)"],
    "senior": ["Big tech and top product companies", "Leadership roles at growth-stage startups", "GCC leadership tracks"],
}


def level_of(years: float) -> str:
    if years < 1:
        return "fresher"
    if years < 3:
        return "junior"
    if years < 7:
        return "mid"
    return "senior"


def _fallback(profile: dict, ats: dict, target_role: str) -> CareerRoadmap:
    role, rp = role_profile(target_role)
    if not role:
        role, rp = ats["target_role"], ROLE_PROFILES[ats["target_role"]]
    have = set(profile.get("skills", []))
    core_gaps = [s for s in rp["core"] if s not in have]
    bonus_gaps = [s for s in rp["bonus"] if s not in have]
    gaps = core_gaps + bonus_gaps
    readiness = round(100 * (len(rp["core"]) - len(core_gaps)) / len(rp["core"]) * 0.7 + ats["score"] * 0.3)
    level = level_of(profile.get("years_experience") or 0)

    phases = [("Month 1", "Strengthen the foundations"), ("Month 2-3", "Core skills + first project"),
              ("Month 4-5", "Advanced stack + deploy"), ("Month 6", "Interview mode ON")]
    buckets = [core_gaps[:2], core_gaps[2:4] + bonus_gaps[:1], bonus_gaps[1:4], ["Data Structures & Algorithms", "System Design"] if level != "fresher" else ["Data Structures & Algorithms"]]
    milestones = []
    for (phase, title), skills in zip(phases, buckets):
        skills = skills or (rp["bonus"][:2] if phase != "Month 6" else ["Mock interviews"])
        milestones.append(Milestone(
            phase=phase, title=title,
            goals=[f"Learn {s} to a level where you can explain trade-offs" for s in skills] +
                  (["Polish resume with quantified bullets", "Do 3 mock interviews on this platform"] if phase == "Month 6" else []),
            resources=[RESOURCES[s] for s in skills if s in RESOURCES] or ["roadmap.sh", "freeCodeCamp"],
            project={"Month 1": f"Small {role} utility that uses {', '.join(skills[:2]) or 'your core stack'}",
                     "Month 2-3": f"A deployed {role} project solving a real Indian use case (e.g. kirana inventory, mess menu, PG finder)",
                     "Month 4-5": "Add auth, tests, CI/CD and monitoring to your best project; write a README with metrics",
                     "Month 6": "Contribute to one open-source issue; publish a write-up of your best project"}[phase],
        ))
    return CareerRoadmap(
        current_level=f"{level.title()} ({profile.get('years_experience') or 0:g} yrs)", target_role=role, readiness=max(5, min(readiness, 98)),
        skill_gaps=gaps[:8], milestones=milestones, target_companies=COMPANIES[level],
        salary_insight=f"Indicative for {role} at {level} level: {SALARY[level]}. Varies widely by company tier, city and negotiation.",
        chai_tip="Two hours a day for six months. Consistency beats motivation. आगे बढ़ो!",
    )


async def roadmap(profile: dict, ats: dict, target_role: str, context: str, critique: str = "") -> tuple[dict, bool]:
    role = target_role or ats["target_role"]
    user = (f"RETRIEVED ROADMAP NOTES:\n{context}\n\nTARGET ROLE: {role}\nCURRENT SKILLS: {', '.join(profile.get('skills', []))}\n"
            f"YEARS OF EXPERIENCE: {profile.get('years_experience')}\nDEGREES: {', '.join(profile.get('degrees', []))}\n"
            f"ATS SCORE: {ats['score']}\nMISSING KEYWORDS: {', '.join(ats['missing_keywords'])}")
    if critique:
        user += f"\n\nA REVIEWER REJECTED YOUR PREVIOUS ANSWER. Fix these problems:\n{critique}"
    result = await structured(CareerRoadmap, SYSTEM, user, temperature=0.5)
    if result and result.milestones:
        return result.model_dump(), True
    return _fallback(profile, ats, role).model_dump(), False
