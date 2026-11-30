"""Synthetic resumes + JDs for demos. Every document still goes through the real
parser, ATS scorer and ranking pipeline (heuristic mode, no LLM cost)."""
import asyncio
import random
from datetime import datetime, timedelta, timezone

from app.agents import recruiter_agent, resume_agent
from app.database.mongodb import db, new_id
from app.rag import vector_store
from app.services import ranking_service
from app.services.ats_service import parse_job_description, score_resume

FIRST = ["Aarav", "Ananya", "Vihaan", "Diya", "Arjun", "Ishita", "Kabir", "Meera", "Rohan", "Sneha", "Aditya", "Fatima",
         "Harpreet", "Karthik", "Lakshmi", "Nikhil", "Pooja", "Rahul", "Sana", "Tanvi", "Varun", "Zoya", "Siddharth",
         "Neha", "Imran", "Gaurav", "Divya", "Manish", "Riya", "Joseph"]
LAST = ["Sharma", "Iyer", "Reddy", "Khan", "Singh", "Patel", "Nair", "Gupta", "Das", "Menon", "Joshi", "Banerjee",
        "Kulkarni", "Fernandes", "Chauhan", "Rao", "Mishra", "Pillai", "Agarwal", "Bose"]
CITIES = ["Bengaluru", "Pune", "Hyderabad", "Gurugram", "Noida", "Chennai", "Mumbai", "Kolkata", "Indore", "Jaipur", "Kochi", "Ahmedabad"]
COLLEGES = ["VIT Vellore", "NIT Trichy", "SRM University", "Manipal Institute of Technology", "IIIT Hyderabad", "DTU Delhi",
            "PES University", "Amity University", "KIIT Bhubaneswar", "Pune Institute of Computer Technology", "Anna University", "BITS Pilani"]
COMPANIES = ["Infosys", "TCS", "Wipro", "a Bengaluru fintech startup", "an e-commerce unicorn", "Accenture", "a SaaS startup",
             "Cognizant", "a healthtech startup", "a logistics startup"]

TRACKS = {
    "Full Stack Developer": ["JavaScript", "React", "Node.js", "Express", "MongoDB", "SQL", "Git", "HTML", "CSS", "TypeScript", "Docker", "AWS", "Redux", "Tailwind CSS"],
    "Backend Developer": ["Java", "Spring Boot", "SQL", "REST APIs", "Microservices", "Docker", "Kafka", "Redis", "AWS", "Git", "Python", "Kubernetes"],
    "Data Analyst": ["SQL", "Excel", "Power BI", "Python", "Pandas", "Tableau", "Statistics", "Data Analysis"],
    "AI/ML Engineer": ["Python", "Machine Learning", "Deep Learning", "PyTorch", "NLP", "Generative AI", "LangChain", "RAG", "FastAPI", "Docker", "Scikit-learn"],
    "Frontend Developer": ["JavaScript", "React", "TypeScript", "HTML", "CSS", "Next.js", "Redux", "Jest", "Figma", "Git"],
    "DevOps Engineer": ["Linux", "Docker", "Kubernetes", "AWS", "Terraform", "CI/CD", "Python", "Git"],
}
STRONG = [
    "Built {a} using {s1} and {s2}, serving {n}+ daily users with 99.9% uptime",
    "Reduced {b} latency by {p}% by introducing {s1} caching and query optimisation",
    "Automated {c} with {s1}, saving {h} hours of manual work every week",
    "Led a team of {t} to ship {a} in {w} weeks, increasing conversion by {p}%",
    "Designed {s1} pipelines processing {n}K records/day, cutting report time from {h} hours to {t} minutes",
]
WEAK = [
    "Responsible for working on {a} using {s1}",
    "Worked on {b} module and helped with {s2} tasks",
    "Involved in {c} for the team",
    "Assisted in testing and bug fixing of {a}",
]
THINGS_A = ["a payments dashboard", "an inventory management app", "a food delivery tracker", "a hostel mess feedback portal", "a job portal", "a chatbot for customer support"]
THINGS_B = ["checkout", "search", "authentication", "reporting", "notification"]
THINGS_C = ["daily sales reporting", "deployment workflows", "data cleaning", "regression testing", "invoice reconciliation"]


def _fill(tpl: str, skills: list[str]) -> str:
    r = random.Random(tpl + "".join(skills))
    return tpl.format(a=r.choice(THINGS_A), b=r.choice(THINGS_B), c=r.choice(THINGS_C), s1=skills[0], s2=skills[-1],
                      n=r.choice([2, 5, 10, 25, 50]), p=r.choice([18, 25, 32, 40, 60]), h=r.choice([6, 10, 15, 20]),
                      t=r.choice([3, 4, 5, 6]), w=r.choice([4, 6, 8]))


def synthetic_resume(rng: random.Random, track: str | None = None) -> tuple[str, str]:
    track = track or rng.choice(list(TRACKS))
    pool = TRACKS[track]
    skills = rng.sample(pool, k=rng.randint(max(3, len(pool) // 3), len(pool)))
    quality = rng.random()
    years = rng.choice([0, 0, 0.5, 1, 2, 3, 4, 6]) if quality > 0.2 else rng.choice([0, 1])
    name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
    city = rng.choice(CITIES)
    handle = name.lower().replace(" ", ".")
    lines = [name.upper() if rng.random() < 0.3 else name, f"{city}, India | {handle}@gmail.com | +91 9{rng.randint(100000000, 999999999)}"]
    if quality > 0.35:
        lines.append(f"linkedin.com/in/{handle.replace('.', '-')}" + (f" | github.com/{handle.replace('.', '')}" if quality > 0.5 else ""))
    if quality > 0.45:
        lines += ["", "SUMMARY", f"{track} with {'hands-on project' if years < 1 else f'{years:g} years of'} experience in {', '.join(skills[:3])}."
                  + (" Hardworking team player and quick learner." if quality < 0.7 else "")]
    def bullet_lines(k: int) -> list[str]:
        out = []
        for _ in range(k):
            tpl = rng.choice(STRONG if rng.random() < quality else WEAK)
            line = _fill(tpl, rng.sample(skills, 2))
            if tpl in STRONG:
                line += rng.choice([", collaborating with product and design teams", ", with unit tests and code reviews",
                                    ", documented for onboarding new engineers", ""])
            out.append("• " + line)
        return out

    if years:
        lines += ["", "EXPERIENCE", f"{track} | {rng.choice(COMPANIES)} | Jun {2025 - int(years) - (1 if years < 1 else 0)} - Present"]
        lines += bullet_lines(rng.randint(4, 6))
    if quality > 0.15 or not years:
        lines += ["", "PROJECTS"] + bullet_lines(rng.randint(3, 5))
    lines += ["", "SKILLS", ", ".join(skills)]
    lines += ["", "EDUCATION", f"B.Tech, Computer Science, {rng.choice(COLLEGES)}, {2025 - int(years)} | CGPA {rng.choice([7.1, 7.6, 8.2, 8.7, 9.1])}"]
    if rng.random() < 0.4:  # only some freshers list coursework; keeps the skill-supply chart realistic
        courses = rng.sample(["Data Structures", "DBMS", "Operating Systems", "Computer Networks", "OOP"], k=rng.randint(2, 4))
        lines.append("Relevant coursework: " + ", ".join(courses))
    if quality > 0.3:
        lines += ["", "CERTIFICATIONS", rng.choice(["• AWS Certified Cloud Practitioner", "• NPTEL Programming in Java (Elite)",
                                                     "• Google Data Analytics Certificate", "• Meta Front-End Developer Certificate"])]
    if quality < 0.4:
        lines += ["", "PERSONAL DETAILS", "Father's Name: Mr. " + rng.choice(LAST), "Date of Birth: 12/03/2002", "Marital Status: Single",
                  "", "DECLARATION", "I hereby declare that the above information is true to the best of my knowledge."]
    if quality > 0.75:
        lines += ["", "ACHIEVEMENTS", f"• Finalist, Smart India Hackathon; solved {rng.randint(150, 600)}+ problems on LeetCode"]
    return "\n".join(lines), track


DEMO_USERS = {
    "candidate": ("Rohan Verma", "demo.candidate@naukrilagwado.ai"),
    "recruiter": ("Priya Iyer", "demo.recruiter@naukrilagwado.ai"),
    "admin": ("Placement Cell Admin", "demo.admin@naukrilagwado.ai"),
}


async def demo_user(role: str) -> dict:
    """Get-or-create the one-click demo account for a role."""
    name, email = DEMO_USERS[role]
    user = await db.users.find_one({"email": email})
    if not user:
        user = await db.users.insert({"name": name, "email": email, "role": role, "demo": True, "password_hash": ""})
    return user


DEMO_JOBS = [
    ("Full Stack Developer (MERN) - PaisaPay, Bengaluru", "Full Stack Developer", """Full Stack Developer (MERN) - PaisaPay (fictional fintech), Bengaluru
We are hiring a Full Stack Developer with 1-3 years of experience to build our UPI merchant dashboard.
Must have: strong JavaScript, React, Node.js, Express and MongoDB. Required: REST APIs, Git.
Good to have: TypeScript, Redux, Docker, AWS, CI/CD, unit testing with Jest.
You will own features end to end, work with product and design, and ship weekly."""),
    ("Data Analyst - KiranaKart, Gurugram", "Data Analyst", """Data Analyst - KiranaKart (fictional quick-commerce), Gurugram
Looking for a Data Analyst with 0-2 years experience.
Must have: SQL, Excel and Power BI. Required: strong statistics and data analysis fundamentals.
Good to have: Python, Pandas, Tableau, A/B testing experience and stakeholder communication.
You will build dashboards on order funnels, delivery SLAs and dark-store inventory."""),
    ("GenAI Engineer - ChaiGPT Labs, Pune", "AI/ML Engineer", """GenAI Engineer - ChaiGPT Labs (fictional AI startup), Pune
2+ years building ML or LLM applications.
Must have: Python, Machine Learning, Generative AI, LangChain and RAG with vector databases.
Required: FastAPI and Docker for deployment. Good to have: PyTorch, NLP, AWS, evaluation of LLM outputs.
You will build multilingual (Hindi/English) support agents for Indian SMBs."""),
]


async def seed(count: int = 60, seed_value: int = 42) -> dict:
    rng = random.Random(seed_value)
    now = datetime.now(timezone.utc)
    analyses = 0
    for i in range(count):
        text, track = synthetic_resume(rng)
        profile, _ = await resume_agent.parse(text, use_llm=False)
        ats = score_resume(text, profile, track if rng.random() < 0.7 else "")
        when = now - timedelta(days=rng.randint(0, 29), hours=rng.randint(0, 23))
        await db.analyses.insert({
            "user_id": "seed", "demo": True, "filename": f"demo_resume_{i + 1}.txt",
            "persona": rng.choice(["hr_didi", "mummy", "sharma_ji", "bhaiya"]), "created_at": when.isoformat(),
            "profile": profile, "ats": ats, "engines": {"parser": "heuristic"},
        })
        analyses += 1

    owner = (await demo_user("recruiter"))["id"]  # seeded jobs show up in the demo recruiter portal
    jobs = 0
    for title, track, desc in DEMO_JOBS:
        job = await db.jobs.insert({"user_id": owner, "demo": True, "title": title, "description": desc,
                                    "jd": parse_job_description(desc), "candidates": []})
        jd_vec = await asyncio.to_thread(ranking_service.jd_vector, desc)
        cands = []
        for _ in range(rng.randint(8, 12)):
            text, _ = synthetic_resume(rng, track if rng.random() < 0.75 else None)
            cid = new_id()
            profile, _ = await resume_agent.parse(text, use_llm=False)
            ats = score_resume(text, profile, "", desc)
            vecs = await asyncio.to_thread(vector_store.add_resume, job["id"], cid, profile["name"], text)
            m = ranking_service.match(profile, ats, job["jd"], jd_vec, vecs)
            note = recruiter_agent.heuristic_note(profile, ats, m).model_dump()
            cands.append({"id": cid, "filename": f"{profile['name'].replace(' ', '_')}.txt", "status": "new", "text": text,
                          "profile": profile, "ats": ats, "match": m, "note": note, "duplicate": False,
                          "engines": {"notes": "heuristic"}, "trace": []})
        cands.sort(key=lambda c: -c["match"]["overall"])
        for r, c in enumerate(cands, 1):
            c["rank"] = r
        await db.jobs.update(job["id"], {"candidates": cands})
        jobs += 1
    return {"analyses": analyses, "jobs": jobs}


async def clear() -> dict:
    jobs = await db.jobs.find({"demo": True})
    for j in jobs:
        await asyncio.to_thread(vector_store.drop_job, j["id"])
    return {"analyses": await db.analyses.delete_many({"demo": True}), "jobs": await db.jobs.delete_many({"demo": True})}
