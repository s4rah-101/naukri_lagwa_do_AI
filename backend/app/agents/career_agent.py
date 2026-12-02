"""Career Roadmap Agent: skill-gap analysis -> phased 6-month plan."""
from app.agents.llm import GUARDRAILS, structured
from app.models.resume import CareerRoadmap, Milestone
from app.services.skills import ROLE_PROFILES, TECH_FAMILIES, role_family, role_profile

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
    # core engineering
    "AutoCAD": "Autodesk Design Academy (free)", "SolidWorks": "SOLIDWORKS tutorials (MySolidWorks)", "CATIA": "NPTEL CAD courses + Dassault 3DS Academy",
    "ANSYS": "Ansys Innovation Courses (free)", "GD&T": "NPTEL GD&T lectures", "MATLAB": "MATLAB Onramp (free)", "Six Sigma": "CSSC free Six Sigma Yellow Belt",
    "Lean Manufacturing": "NPTEL Lean Manufacturing", "PLC": "NPTEL Industrial Automation & Control", "Power Systems": "NPTEL Power System Analysis",
    "Embedded C": "NPTEL Embedded Systems Design", "Microcontrollers": "NPTEL Microprocessors & Microcontrollers", "Verilog": "HDLBits (free practice)",
    "VLSI": "NPTEL VLSI Design", "STAAD Pro": "Bentley LEARN (STAAD.Pro)", "Revit": "Autodesk Design Academy", "Primavera": "Oracle Primavera P6 tutorials",
    "Quantity Estimation": "NPTEL Estimation & Costing + IS 1200", "Aspen Plus": "AspenTech Academic resources + NPTEL Process Simulation",
    # business & finance
    "Tally": "Tally Education (TallyPrime)", "GST": "GST portal tutorials + ICAI GST material", "Taxation": "incometax.gov.in e-learning + ICAI material",
    "Accounting": "ICAI study material / Coursera Financial Accounting", "Financial Modeling": "CFI free courses + Damodaran Online",
    "Valuation": "Aswath Damodaran's valuation course (free)", "Business Analysis": "IIBA BA resources + Coursera BA courses",
    "Project Management": "Google Project Management Certificate (Coursera, audit)", "PowerPoint": "Microsoft Learn PowerPoint",
    "Supply Chain Management": "NPTEL Supply Chain Management", "Procurement": "NPTEL Operations & Supply Chain courses",
    # marketing, sales, HR
    "Digital Marketing": "Google Digital Garage / Skillshop", "SEO": "Google Search Central + Ahrefs Academy", "Performance Marketing": "Google Skillshop + Meta Blueprint",
    "Google Analytics": "Google Analytics Academy (Skillshop)", "Social Media Marketing": "Meta Blueprint + HubSpot Academy",
    "Content Writing": "HubSpot Content Marketing + Google Technical Writing", "Email Marketing": "HubSpot Email Marketing course",
    "CRM": "HubSpot CRM course / Salesforce Trailhead", "Salesforce": "Salesforce Trailhead", "Recruitment": "LinkedIn Learning recruiting courses + SHRM resources",
    "Labour Laws": "NPTEL Labour Law + the new labour codes", "Payroll": "greytHR / Keka academy guides",
    # design, healthcare, law, education
    "Figma": "Figma Learn (help.figma.com)", "UI Design": "Google UX Design Certificate (Coursera, audit)", "User Research": "NN/g articles + Google UX Certificate",
    "Adobe Photoshop": "Adobe Learn tutorials", "Adobe Illustrator": "Adobe Learn tutorials", "Video Editing": "Adobe Premiere Pro / DaVinci Resolve tutorials",
    "Clinical Research": "NIDA GCP training (free) + ICRI courses", "Good Clinical Practice": "NIDA ICH-GCP free certification",
    "Pharmacovigilance": "Uppsala Monitoring Centre e-learning", "Regulatory Affairs": "CDSCO guidelines + RAPS resources", "GMP": "WHO GMP training modules",
    "Legal Research": "SCC Online / Manupatra tutorials", "Contract Drafting": "NLSIU / NALSAR online drafting courses", "Corporate Law": "Companies Act bare act + ICSI material",
    "Lesson Planning": "NISHTHA / DIKSHA teacher training", "Curriculum Development": "SWAYAM courses on pedagogy",
    "Communication": "Toastmasters club / Coursera communication courses",
}

# What changes by job family: final-month interview prep, project ideas, where to apply, and pay
PLAYBOOK = {
    "Software": {
        "prep": ["Data Structures & Algorithms", "System Design"], "resources": ["roadmap.sh", "freeCodeCamp"],
        "projects": ["Small {role} utility that uses {skills}",
                     "A deployed {role} project solving a real Indian use case (e.g. kirana inventory, mess menu, PG finder)",
                     "Add auth, tests, CI/CD and monitoring to your best project; write a README with metrics",
                     "Contribute to one open-source issue; publish a write-up of your best project"],
    },
    "Data & AI": {
        "prep": ["SQL interview questions", "Statistics and product case studies"], "resources": ["Kaggle Learn", "roadmap.sh"],
        "projects": ["Small analysis of a public Indian dataset (data.gov.in) using {skills}",
                     "An end-to-end {role} project on real Indian data that answers a clear business question",
                     "Turn your best project into a dashboard or API; document assumptions, metrics and limitations",
                     "Publish a write-up or Kaggle notebook of your best project"],
        "companies": ["Analytics and consulting firms (Fractal, Tiger Analytics, LatentView, Mu Sigma)", "Data teams at GCCs and product companies", "Startups via Wellfound, Cutshort and LinkedIn"],
    },
    "Core Engineering": {
        "prep": ["Core subject fundamentals (GATE-level revision)", "Technical questions on your projects and internship"], "resources": ["NPTEL courses", "SWAYAM"],
        "projects": ["Model and document a small component or system using {skills}",
                     "A mini-project solving a real plant or site problem (cut cycle time, design a fixture, size a load, estimate a structure)",
                     "Industrial training or internship project with a measurable result; prepare a report with drawings and calculations",
                     "Turn your best project into a 1-page case study with numbers (cost saved, time reduced, defects cut)"],
        "companies": ["Core PSUs through GATE (NTPC, BHEL, IOCL, ONGC) and state utilities", "Manufacturing, EPC and infrastructure firms (L&T, Tata group, Mahindra, Bosch, Siemens)",
                      "Engineering services and design firms (Tata Elxsi, Cyient, Quest Global)", "Semiconductor and embedded companies (TI, Qualcomm, NXP) for electronics"],
    },
    "Business & Finance": {
        "prep": ["Case studies and numerical aptitude", "Accounting and finance fundamentals"], "resources": ["Coursera (audit)", "ICAI / NISM resources"],
        "projects": ["Practice exercise using {skills} (e.g. books for a mock small business, or a model of a listed Indian company)",
                     "A case study on a real Indian company or process using {skills}",
                     "An internship or live project with a measurable outcome (₹ saved, turnaround time cut, reports automated)",
                     "Prepare 2-3 case studies to discuss in interviews and practise case questions"],
        "companies": ["Big 4 and CA firms (Deloitte, EY, KPMG, PwC)", "Banks, NBFCs and fintechs", "Finance, strategy and ops teams at MNC GCCs and Indian corporates", "Consulting and analytics firms"],
    },
    "Marketing & Sales": {
        "prep": ["Campaign and sales case questions", "A mock pitch of a product you like"], "resources": ["Google Skillshop", "HubSpot Academy"],
        "projects": ["Run a small campaign or content series for a local business or college club using {skills}",
                     "Grow a page, blog or channel and track results in analytics",
                     "Plan a full campaign with budget and KPIs; earn a free Google, HubSpot or Meta certification",
                     "Build a portfolio of results with numbers (reach, CTR, leads, revenue)"],
        "companies": ["Digital agencies and D2C brands", "Sales and marketing trainee programs at FMCG and consumer companies", "EdTech, SaaS and fintech sales teams", "Startups via LinkedIn, Internshala and Wellfound"],
    },
    "People & Operations": {
        "prep": ["Situational and process questions", "Excel test practice"], "resources": ["LinkedIn Learning", "NPTEL"],
        "projects": ["Shadow and document one process end to end (hiring, onboarding, inventory, support) using {skills}",
                     "A live project or internship improving one metric (time-to-hire, stock-outs, resolution time)",
                     "Build SOPs, trackers and an Excel dashboard for that process; quantify the impact",
                     "Prepare a numbers-backed example for every resume bullet"],
        "companies": ["HR and staffing firms (TeamLease, Randstad, Quess)", "Corporate HR and ops teams at MNCs and GCCs", "E-commerce and logistics (Amazon, Flipkart, Delhivery)", "Manufacturing, retail and BPO/KPO companies"],
    },
    "Design & Creative": {
        "prep": ["A portfolio walkthrough", "A timed design challenge"], "resources": ["Figma Learn", "Adobe Learn"],
        "projects": ["Redesign one screen, poster or brand asset for a local business using {skills}",
                     "A full case study: research, sketches or wireframes, iterations and final design",
                     "A portfolio site (Behance, Dribbble or your own) with 3 case studies",
                     "Take 2 freelance or college briefs and add results or testimonials"],
        "companies": ["Design and branding agencies", "Product startups and SaaS companies", "Media, advertising and content studios", "Freelance platforms (Behance, Upwork)"],
    },
    "Healthcare & Life Sciences": {
        "prep": ["Guidelines and regulations questions (ICH-GCP, GMP)", "Core subject revision"], "resources": ["SWAYAM / NPTEL life-science courses", "WHO e-learning"],
        "projects": ["Study and summarise one guideline relevant to {skills}",
                     "A certificate course with a practical case study (e.g. adverse-event case processing, a method validation)",
                     "Industrial training or internship with a documented contribution",
                     "Prepare answers on regulations, documentation and your training projects"],
        "companies": ["CROs (IQVIA, Parexel, Syneos Health)", "Pharma companies (Sun Pharma, Dr. Reddy's, Cipla, Lupin)", "Life-sciences teams at KPOs (Accenture, Cognizant)", "Hospitals and research institutes"],
    },
    "Legal": {
        "prep": ["A drafting test", "Recent judgments and bare acts in your area"], "resources": ["LiveLaw / Bar & Bench", "SCC Online blog"],
        "projects": ["Summarise five recent judgments related to {skills}",
                     "Draft sample agreements, notices or petitions and get feedback from a senior",
                     "An internship with a firm or chambers; build a portfolio of writing samples",
                     "Publish one article on a legal blog"],
        "companies": ["Law firms (tier 1 to 3)", "In-house legal teams at corporates", "Legal process outsourcing and legal-tech firms", "Chambers of senior advocates, or judicial services prep"],
    },
    "Education": {
        "prep": ["A demo class", "Subject knowledge and teaching-method questions"], "resources": ["DIKSHA", "SWAYAM"],
        "projects": ["Create lesson plans for three topics using {skills}",
                     "Teach demo classes (online or locally) and collect feedback",
                     "Clear the required eligibility test (CTET/state TET, NET/SET) and build a teaching portfolio",
                     "Record two demo lectures to share with schools or institutes"],
        "companies": ["Schools (CBSE, ICSE, IB, state boards)", "Coaching institutes", "EdTech companies", "Colleges (with NET/SET)"],
    },
    "General": {
        "prep": ["Aptitude and group discussion practice", "HR interview stories"], "resources": ["Coursera (audit)", "NPTEL"],
        "projects": ["Build a small tracker or report in Excel that practises {skills}",
                     "Volunteer or intern on a real project in an area you enjoy",
                     "Pick a direction (sales, operations, analytics, HR, marketing) and complete one certification",
                     "Write numbers-backed stories for your top three achievements"],
        "companies": ["Management trainee programs at Indian corporates", "Banks and NBFCs (sales and operations roles)", "E-commerce, retail and logistics operations", "BPO/KPO and customer success teams"],
    },
}

SALARY_GENERAL = {  # indicative only, for non-software roles
    "fresher": "~2.5-6 LPA for most roles; top campuses, Big 4 and MNC trainee programs pay more",
    "junior": "~4-10 LPA depending on company, city and certifications",
    "mid": "~8-20 LPA",
    "senior": "~18-40+ LPA in leadership roles",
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
    family = role_family(role)
    play = PLAYBOOK.get(family, PLAYBOOK["General"])
    prep = play["prep"] if family != "Software" or level != "fresher" else play["prep"][:1]

    phases = [("Month 1", "Strengthen the foundations"), ("Month 2-3", "Core skills + first project"),
              ("Month 4-5", "Advanced skills + real-world proof"), ("Month 6", "Interview mode ON")]
    buckets = [core_gaps[:2], core_gaps[2:4] + bonus_gaps[:1], bonus_gaps[1:4]]
    milestones = []
    for i, ((phase, title), template) in enumerate(zip(phases, play["projects"])):
        if i < 3:
            skills = buckets[i] or rp["bonus"][:2]
            goals = [f"Learn {s} to a level where you can explain it with an example" for s in skills]
            resources = [RESOURCES[s] for s in skills if s in RESOURCES] or play["resources"]
        else:
            skills = prep
            goals = [f"Practise {p}" for p in prep] + ["Polish resume with quantified bullets", "Do 3 mock interviews on this platform"]
            resources = ["Mock interviews on this platform"] + play["resources"][:1]
        milestones.append(Milestone(
            phase=phase, title=title, goals=goals, resources=resources,
            project=template.format(role=role, skills=", ".join(skills[:2]) or "your core skills"),
        ))
    tech = family in TECH_FAMILIES
    return CareerRoadmap(
        current_level=f"{level.title()} ({profile.get('years_experience') or 0:g} yrs)", target_role=role, readiness=max(5, min(readiness, 98)),
        skill_gaps=gaps[:8], milestones=milestones, target_companies=play.get("companies") or COMPANIES[level],
        salary_insight=f"Indicative for {role} at {level} level: {(SALARY if tech else SALARY_GENERAL)[level]}. Varies widely by company tier, city and negotiation.",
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
