"""Project Recommender Agent: a tool-calling (ReAct) agent that proposes portfolio projects closing skill gaps.

With an LLM configured, the model decides which tools to call (knowledge-base search, role requirements, resume
lookup, project catalogue) before committing to a structured `ProjectPlan`. Offline, a greedy set-cover over the
project catalogue picks the projects that close the most gaps.
"""
import logging

from langchain_core.tools import tool

from app.agents.llm import GUARDRAILS, get_llm, status
from app.config import settings
from app.models.resume import ProjectIdea, ProjectPlan
from app.rag.retriever import cite, format_context, retrieve_knowledge
from app.services.skills import ROLE_PROFILES, role_profile

log = logging.getLogger(__name__)
MAX_STEPS = 12  # LangGraph recursion limit for the ReAct loop (~5 tool calls)

SYSTEM = f"""You are the Project Recommender agent of 'Naukri Lagwa Do'. Propose 3-4 portfolio projects that would
most strengthen THIS candidate's resume for the target role.
Work like a researcher before answering:
1. Call get_role_requirements for the target role.
2. Call check_resume for the skills you are considering, so you never recommend proving a skill the resume already proves well.
3. Call search_career_knowledge for what makes a strong project for this role.
4. Optionally call suggest_catalogue_projects for vetted starting points, then adapt them to the candidate.
Every project must demonstrate at least one skill from the candidate's gap list, build on their existing stack, and
avoid duplicating projects already on the resume. Prefer real Indian use cases. {GUARDRAILS}"""

# skill-tagged project catalogue; also the offline engine
CATALOGUE: list[dict] = [
    {"title": "Kirana Store Inventory & Billing App", "roles": ["Full Stack Developer", "Backend Developer"],
     "skills": ["React", "Node.js", "Express", "MongoDB", "REST APIs", "Docker"], "difficulty": "Intermediate", "timeline": "3-4 weeks",
     "pitch": "Inventory, GST billing and low-stock alerts for neighbourhood kirana shops.",
     "features": ["JWT auth with owner/staff roles", "Barcode-based product lookup", "GST invoice PDF export", "Low-stock WhatsApp/email alerts", "Dockerised deploy with CI"]},
    {"title": "PG / Hostel Finder with Reviews", "roles": ["Full Stack Developer", "Frontend Developer"],
     "skills": ["Next.js", "TypeScript", "SQL", "REST APIs", "AWS"], "difficulty": "Intermediate", "timeline": "3-4 weeks",
     "pitch": "Search, filter and review PGs near colleges and tech parks, with map view.",
     "features": ["Server-side rendered listing pages", "Filters by rent, food, distance", "Verified reviews with moderation", "Image upload to S3", "Lighthouse score > 90"]},
    {"title": "Real-time Mess Menu & Feedback Board", "roles": ["Frontend Developer", "Full Stack Developer"],
     "skills": ["React", "TypeScript", "Redux", "Tailwind CSS", "Jest"], "difficulty": "Beginner", "timeline": "2 weeks",
     "pitch": "Hostel mess menu with live ratings so wardens see food feedback daily.",
     "features": ["Live updates over WebSockets", "Accessible, responsive UI", "Unit tests with Jest + RTL", "Weekly analytics chart"]},
    {"title": "Component Library + Storybook Design System", "roles": ["Frontend Developer"],
     "skills": ["React", "TypeScript", "CSS", "Jest", "Figma", "Cypress"], "difficulty": "Advanced", "timeline": "4 weeks",
     "pitch": "A reusable, accessible UI kit published to npm and documented in Storybook.",
     "features": ["Figma tokens -> CSS variables", "WCAG-compliant components", "Visual regression with Cypress", "Published npm package with semver"]},
    {"title": "UPI-style Payment Ledger API", "roles": ["Backend Developer"],
     "skills": ["Java", "Spring Boot", "SQL", "Redis", "Microservices", "Docker", "System Design"], "difficulty": "Advanced", "timeline": "4-5 weeks",
     "pitch": "Idempotent money-transfer service with double-entry ledger and rate limiting.",
     "features": ["Idempotency keys and retries", "Double-entry ledger in PostgreSQL", "Redis rate limiter", "Load test report (k6) with p95 latency", "Architecture diagram in README"]},
    {"title": "URL Shortener at Scale", "roles": ["Backend Developer", "DevOps Engineer"],
     "skills": ["Python", "FastAPI", "Redis", "Docker", "System Design", "AWS"], "difficulty": "Intermediate", "timeline": "2-3 weeks",
     "pitch": "Short links with analytics, caching and horizontal scaling.",
     "features": ["Base62 key generation", "Redis cache with TTL", "Click analytics dashboard", "Benchmarks before/after caching"]},
    {"title": "Railway Ticket Waitlist Predictor", "roles": ["Data Scientist", "AI/ML Engineer"],
     "skills": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "Statistics", "FastAPI"], "difficulty": "Intermediate", "timeline": "3 weeks",
     "pitch": "Predicts the probability a waitlisted ticket will confirm, served as an API.",
     "features": ["EDA notebook with clear findings", "Model comparison with cross-validation", "Calibrated probabilities", "FastAPI endpoint + simple UI"]},
    {"title": "Crop Disease Detector from Leaf Photos", "roles": ["AI/ML Engineer", "Data Scientist"],
     "skills": ["Deep Learning", "PyTorch", "Computer Vision", "Python", "Docker"], "difficulty": "Advanced", "timeline": "4 weeks",
     "pitch": "Farmers upload a leaf photo and get a likely disease and remedy in their language.",
     "features": ["Transfer learning on PlantVillage", "Confusion matrix + per-class metrics", "On-device friendly model size", "Hindi/regional language output"]},
    {"title": "Government Scheme Q&A Assistant (RAG)", "roles": ["AI/ML Engineer"],
     "skills": ["Generative AI", "LangChain", "RAG", "Python", "FastAPI", "NLP"], "difficulty": "Advanced", "timeline": "3-4 weeks",
     "pitch": "Answers citizen questions about government schemes with citations from official PDFs.",
     "features": ["PDF ingestion + chunking strategy", "Vector search with source citations", "Hallucination guard (answer only from context)", "Retrieval evaluation set"]},
    {"title": "City AQI & Commute Insights Dashboard", "roles": ["Data Analyst", "Data Scientist"],
     "skills": ["SQL", "Power BI", "Excel", "Data Analysis", "Statistics", "Tableau"], "difficulty": "Beginner", "timeline": "2 weeks",
     "pitch": "Dashboard linking air quality to commute patterns across Indian metros.",
     "features": ["Cleaned public CPCB dataset", "SQL views for KPIs", "Interactive Power BI/Tableau report", "3 written insights with recommendations"]},
    {"title": "E-commerce Funnel & A/B Test Analysis", "roles": ["Data Analyst", "Product Manager"],
     "skills": ["SQL", "Python", "Pandas", "A/B Testing", "Statistics", "Data Analysis"], "difficulty": "Intermediate", "timeline": "2 weeks",
     "pitch": "Analyse a festive-sale funnel and evaluate a checkout A/B test.",
     "features": ["Funnel drop-off queries", "Significance test with power analysis", "Cohort retention chart", "One-page recommendation memo"]},
    {"title": "GitOps Deployment Pipeline for a Microservice App", "roles": ["DevOps Engineer"],
     "skills": ["Docker", "Kubernetes", "CI/CD", "Terraform", "AWS", "Linux"], "difficulty": "Advanced", "timeline": "3-4 weeks",
     "pitch": "Infra-as-code + CI/CD that deploys a sample app to Kubernetes with zero-downtime rollouts.",
     "features": ["Terraform-provisioned cluster", "GitHub Actions build/test/scan", "Helm charts + rolling deploys", "Prometheus/Grafana monitoring"]},
    {"title": "Offline-first Expense Splitter App", "roles": ["Android Developer"],
     "skills": ["Kotlin", "Android", "Firebase", "Unit Testing", "REST APIs"], "difficulty": "Intermediate", "timeline": "3 weeks",
     "pitch": "Split trip and flat expenses with friends; works offline and syncs later.",
     "features": ["Jetpack Compose UI", "Room DB with background sync", "UPI deep-link settle-up", "Unit + UI tests"]},
    {"title": "Automated Test Suite for a Public Web App", "roles": ["QA / SDET"],
     "skills": ["Selenium", "Java", "Pytest", "Cypress", "CI/CD", "REST APIs"], "difficulty": "Intermediate", "timeline": "2-3 weeks",
     "pitch": "Page-object test framework with API tests, running nightly in CI.",
     "features": ["Page Object Model", "API contract tests", "Parallel runs in GitHub Actions", "HTML report with flaky-test tracking"]},
    {"title": "Product Teardown + PRD for a Local Services App", "roles": ["Product Manager"],
     "skills": ["Product Management", "Figma", "Data Analysis", "Communication", "Agile"], "difficulty": "Beginner", "timeline": "2 weeks",
     "pitch": "Teardown of an Indian app and a PRD with Figma prototype for one new feature.",
     "features": ["User interviews (5+)", "Prioritised problem statement", "Figma clickable prototype", "Success metrics and rollout plan"]},
]


def _norm(skills) -> set[str]:
    return {s.lower() for s in skills}


def catalogue_matches(gaps: list[str], role: str, have: list[str], k: int = 4) -> list[dict]:
    """Greedy set cover: repeatedly take the project that proves the most still-uncovered gap skills.

    On-role projects win; off-role ones only top the list up to two ideas for roles with a small catalogue.
    """
    uncovered, have_l = _norm(gaps), _norm(have)
    pool = list(CATALOGUE)
    chosen: list[dict] = []
    gain = lambda p: len(_norm(p["skills"]) & uncovered)
    while pool and len(chosen) < k:
        best = max(pool, key=lambda p: (role in p["roles"], gain(p), len(_norm(p["skills"]) & have_l)))
        if len(chosen) >= 2 and not (role in best["roles"] and gain(best)):
            break
        chosen.append(best)
        uncovered -= _norm(best["skills"])
        pool.remove(best)
    return chosen


def _idea(p: dict, gaps: list[str], role: str) -> ProjectIdea:
    gap_l = _norm(gaps)
    closes = [s for s in p["skills"] if s.lower() in gap_l]
    return ProjectIdea(
        title=p["title"], pitch=p["pitch"], difficulty=p["difficulty"], timeline=p["timeline"],
        skills_demonstrated=p["skills"], features=p["features"],
        why_it_helps=(f"Proves {', '.join(closes)} for the {role} role, which your resume does not show yet."
                      if closes else f"Shows end-to-end ownership on the core {role} stack."),
        resume_bullet=f"Built {p['title'].lower()} using {', '.join(p['skills'][:3])}, serving [N] users and "
                      f"improving [metric] by [X]%.",
    )


def _fallback(gaps: list[str], role: str, have: list[str]) -> ProjectPlan:
    return ProjectPlan(
        projects=[_idea(p, gaps, role) for p in catalogue_matches(gaps, role, have)],
        portfolio_tip="Deploy each project, add a README with a screenshot, architecture diagram and one metric, and pin it on GitHub.",
    )


def _tools(profile: dict, text: str, sources: list):
    have = set(profile.get("skills", []))
    lines = [l.strip() for l in text.splitlines() if l.strip()]

    @tool
    def search_career_knowledge(query: str) -> str:
        """Search the curated career knowledge base (resume, ATS, role roadmap and Indian job-market notes)."""
        docs = retrieve_knowledge(query, 3)
        sources.extend(dict(c, used_by="projects") for c in cite(docs))
        return format_context(docs) or "No matching notes."

    @tool
    def get_role_requirements(role: str) -> str:
        """Core and bonus skills recruiters expect for a role, and which of them this candidate already lists."""
        name, rp = role_profile(role)
        if not rp:
            return f"Unknown role. Known roles: {', '.join(ROLE_PROFILES)}"
        fmt = lambda xs: ", ".join(f"{s} ({'has' if s in have else 'missing'})" for s in xs)
        return f"{name}\nCore: {fmt(rp['core'])}\nBonus: {fmt(rp['bonus'])}"

    @tool
    def check_resume(skill_or_topic: str) -> str:
        """Check whether the resume already lists or demonstrates a skill/topic, returning matching resume lines."""
        q = skill_or_topic.lower()
        hits = [l for l in lines if q in l.lower()][:4]
        listed = any(q == s.lower() for s in have)
        return f"Listed in skills: {listed}. Lines mentioning it: {hits or 'none'}"

    @tool
    def suggest_catalogue_projects(skills: list[str], role: str) -> str:
        """Vetted project templates that demonstrate the given skills for a role. Adapt them; do not copy blindly."""
        picks = catalogue_matches(skills, role_profile(role)[0] or role, list(have))
        return "\n".join(f"- {p['title']} [{', '.join(p['skills'])}]: {p['pitch']}" for p in picks) or "No match."

    return [search_career_knowledge, get_role_requirements, check_resume, suggest_catalogue_projects]


async def _react(profile: dict, text: str, user: str, sources: list) -> tuple[ProjectPlan | None, list[dict]]:
    from langchain.agents import create_agent
    from langchain.agents.structured_output import ToolStrategy

    agent = create_agent(get_llm(0.5), _tools(profile, text, sources), system_prompt=SYSTEM,
                         response_format=ToolStrategy(ProjectPlan))
    status["calls"] += 1
    try:
        out = await agent.ainvoke({"messages": [("human", user)]}, {"recursion_limit": MAX_STEPS})
    except Exception as exc:
        status["failures"] += 1
        status["last_error"] = f"{type(exc).__name__}: {str(exc)[:200]}"
        log.warning("Project agent failed: %s", status["last_error"])
        return None, []
    calls = [{"tool": c["name"], "args": c["args"]} for m in out["messages"] for c in (getattr(m, "tool_calls", None) or [])
             if c["name"] != "ProjectPlan"]
    return out.get("structured_response"), calls


def skill_gaps(profile: dict, ats: dict) -> list[str]:
    """Role skills the resume lacks (core first). Computed here so this agent can run in parallel with the roadmap."""
    have = set(profile.get("skills", []))
    rp = ROLE_PROFILES[ats["target_role"]]
    return list(dict.fromkeys(s for s in ats["missing_keywords"] + rp["core"] + rp["bonus"] if s not in have))


async def recommend(profile: dict, ats: dict, text: str, critique: str = "") -> tuple[dict, bool, dict]:
    """Returns (ProjectPlan dict, used_llm, meta) where meta carries tool calls and retrieved sources."""
    role = ats["target_role"]
    have = profile.get("skills", [])
    gaps = skill_gaps(profile, ats)
    meta = {"tool_calls": [], "sources": []}
    if settings.llm_enabled:
        user = (f"TARGET ROLE: {role}\nCURRENT SKILLS: {', '.join(have)}\nSKILL GAPS: {', '.join(gaps)}\n"
                f"EXISTING PROJECT BULLETS:\n" + "\n".join(f"- {b}" for b in profile.get("project_bullets", [])[:8]))
        if critique:
            user += f"\n\nA REVIEWER REJECTED YOUR PREVIOUS ANSWER. Fix these problems:\n{critique}"
        plan, meta["tool_calls"] = await _react(profile, text, user, meta["sources"])
        if plan and plan.projects:
            return plan.model_dump(), True, meta
    return _fallback(gaps, role, have).model_dump(), False, meta
