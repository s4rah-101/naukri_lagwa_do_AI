"""Interview Coach Agent: question bank generation + adaptive mock interview."""
import re

from app.agents.llm import GUARDRAILS, LANGUAGE, structured, structured_chat
from app.models.resume import AnswerEvaluation, InterviewPrep, InterviewQuestion
from app.services.skills import TECH_FAMILIES, role_family

INTERVIEWERS = {
    "hr_uncle": {
        "name": "HR Manager (Mass Recruiter)",
        "emoji": "🧓",
        "style": "a seasoned HR manager at a large Indian IT services company. Formal Indian English, asks about notice period, relocation, shifts, CTC, 'tell me about yourself'. Polite but checks communication closely.",
    },
    "startup_founder": {
        "name": "Startup Founder (Bengaluru)",
        "emoji": "🚀",
        "style": "a fast-talking Bengaluru startup founder. Casual and direct, cares about ownership, shipping speed, 'bias for action', asks scrappy problem-solving and product-sense questions.",
    },
    "bigtech_panel": {
        "name": "Big Tech Panel",
        "emoji": "🧠",
        "style": "a rigorous big-tech interviewer. Probes depth: complexity, trade-offs, scale, edge cases, and STAR-structured behavioural answers. Professional and neutral.",
    },
}

PREP_SYSTEM = """You are the Interview Coach agent of 'Naukri Lagwa Do' (India). Generate interview questions
personalised to THIS candidate's resume and target role, using the retrieved interview playbook. Project questions
must reference the candidate's actual projects. Include India-specific HR questions (notice period, CTC, relocation)."""

TECH_BANK = {
    "Python": ["How are lists and tuples different, and when would you use each?", "Explain decorators and give a real use case from your code."],
    "Java": ["Explain the difference between HashMap and ConcurrentHashMap.", "How does garbage collection work in the JVM?"],
    "JavaScript": ["Explain the event loop with an example of setTimeout vs Promise ordering.", "What is closure? Where did you use it?"],
    "React": ["How does React decide when to re-render a component?", "When would you use useMemo or useCallback, and when is it overkill?"],
    "Node.js": ["How does Node.js handle concurrency with a single thread?", "How would you handle a CPU-heavy task in a Node.js API?"],
    "SQL": ["Write a query to find the second highest salary per department.", "What's the difference between INNER JOIN, LEFT JOIN and a correlated subquery?"],
    "MongoDB": ["When would you embed vs reference documents in MongoDB?", "How do indexes work in MongoDB and how do you find slow queries?"],
    "Machine Learning": ["How do you handle class imbalance?", "Explain the bias-variance trade-off with an example from your work."],
    "Deep Learning": ["Why do we use batch normalisation?", "How would you diagnose a model that's overfitting?"],
    "Generative AI": ["How would you reduce hallucinations in an LLM application?", "How do you evaluate the quality of LLM outputs?"],
    "RAG": ["How do you choose chunk size and overlap for a RAG pipeline?", "How would you evaluate retrieval quality?"],
    "Docker": ["What's the difference between an image and a container?", "How do you reduce Docker image size?"],
    "Kubernetes": ["Explain Deployments vs StatefulSets.", "How does a Service route traffic to pods?"],
    "AWS": ["How would you design a highly available web app on AWS?", "Explain IAM roles vs IAM users."],
    "Data Structures & Algorithms": ["Find the longest substring without repeating characters. Walk me through your approach.", "Detect a cycle in a linked list and explain the complexity."],
    "System Design": ["Design a URL shortener for 100M URLs.", "How would you design a notification system for a food delivery app?"],
    "Data Analysis": ["Walk me through how you'd investigate a 20% drop in daily orders.", "How do you handle missing data?"],
    "Excel": ["When would you use INDEX-MATCH over VLOOKUP?", "How would you build a dynamic dashboard in Excel?"],
    "Power BI": ["What's the difference between a calculated column and a measure in DAX?", "How do you optimise a slow Power BI report?"],
    "Selenium": ["How do you handle flaky tests in Selenium?", "Explain the Page Object Model."],
    "Kotlin": ["Explain coroutines vs threads.", "What are sealed classes and when do you use them?"],
    # core engineering
    "AutoCAD": ["How do you set up layers and dimension styles for a drawing someone else will use?", "What's the difference between model space and paper space?"],
    "SolidWorks": ["How do you build a model so design changes don't break it?", "Explain how you'd create an assembly with mates and check interference."],
    "GD&T": ["What is the difference between flatness and parallelism?", "Why use a position tolerance instead of plus-minus dimensions?"],
    "ANSYS": ["How do you check if your mesh is fine enough?", "Your FEA shows a stress spike at a sharp corner. Is it real?"],
    "Manufacturing Processes": ["How would you choose between casting and machining for a part?", "What causes porosity in welding and how do you prevent it?"],
    "Lean Manufacturing": ["Name the 7 wastes and give an example of one you removed.", "How would you run a kaizen on a bottleneck station?"],
    "Six Sigma": ["Walk me through DMAIC on a real problem.", "What does a process capability (Cpk) of 0.8 tell you?"],
    "Power Systems": ["Why do we use high voltage for transmission?", "How would you size a cable for a 50 kW load?"],
    "PLC": ["How does a PLC scan cycle work?", "How would you write an interlock so two motors never run together?"],
    "Embedded C": ["What does the volatile keyword do and when do you need it?", "How would you debounce a push button in firmware?"],
    "Microcontrollers": ["Polling vs interrupts: when would you use each?", "How do you reduce power consumption on a battery-powered board?"],
    "Verilog": ["Blocking vs non-blocking assignments: what's the difference?", "How do you avoid latches in combinational logic?"],
    "Static Timing Analysis": ["What are setup and hold violations, and how do you fix each?", "What is clock skew?"],
    "Structural Analysis": ["How do you decide the depth of a beam?", "What load combinations do you consider for a residential building?"],
    "Quantity Estimation": ["How do you prepare a BOQ for an RCC slab?", "What is the difference between an estimate and a tender rate?"],
    "Site Execution": ["Concrete cubes failed at 7 days. What do you do?", "How do you plan daily work and manpower on site?"],
    "Process Engineering": ["How do you read a P&ID?", "How would you debottleneck a distillation column?"],
    # business & finance
    "Accounting": ["Explain the three golden rules of accounting with examples.", "What is the difference between provisions and reserves?"],
    "Tally": ["How do you record a purchase with GST in TallyPrime?", "How do you pass a debit note for a purchase return?"],
    "GST": ["What is input tax credit and when can't you claim it?", "Explain the difference between GSTR-1 and GSTR-3B."],
    "Taxation": ["When is TDS deducted on contractor payments, and at what rate?", "Old vs new tax regime: how would you advise a salaried employee?"],
    "Financial Modeling": ["Walk me through how the three financial statements link.", "How do you choose the terminal growth rate in a DCF?"],
    "Financial Analysis": ["Which ratios would you check first for a manufacturing company?", "Revenue grew 20% but cash fell. Why could that happen?"],
    "Business Analysis": ["How do you handle a stakeholder who keeps changing requirements?", "How do you write a good user story with acceptance criteria?"],
    "Project Management": ["Your project is two weeks late. What do you do?", "How do you track risks on a project?"],
    "Supply Chain Management": ["How would you cut stock-outs without raising inventory cost?", "What is the bullwhip effect?"],
    # marketing, sales, HR, support
    "SEO": ["How would you find keywords for a new website?", "Traffic dropped 30% after an update. How do you investigate?"],
    "Digital Marketing": ["How would you spend ₹50,000 to launch a local brand online?", "Which metrics tell you a campaign is working?"],
    "Performance Marketing": ["How do you lower cost per lead on Meta ads?", "What would you test first in an underperforming Google Ads campaign?"],
    "Social Media Marketing": ["How do you plan a monthly content calendar?", "Engagement is falling. What do you change?"],
    "Content Writing": ["How do you research a topic you know nothing about?", "How do you write for SEO without making the article boring?"],
    "B2B Sales": ["Sell me this pen.", "How do you handle the objection 'your price is too high'?"],
    "Lead Generation": ["How do you qualify a lead?", "What does your cold-call or cold-email opening look like?"],
    "Recruitment": ["How do you source candidates for a hard-to-fill role?", "A selected candidate declines the offer at the last minute. What do you do?"],
    "Labour Laws": ["When are PF and ESI applicable to an employee?", "What are the key points of the new labour codes?"],
    "Customer Service": ["How do you calm down an angry customer?", "How do you handle a request you can't fulfil?"],
    # design, healthcare, legal, education
    "Figma": ["How do you use components and auto layout to keep designs consistent?", "Walk me through how you hand off a design to developers."],
    "User Research": ["How do you run a user interview without leading the user?", "How do you turn research notes into design decisions?"],
    "Graphic Design": ["How do you choose fonts and colours for a brand?", "How do you take feedback from a client who 'doesn't like it'?"],
    "Pharmacovigilance": ["What are the four minimum criteria for a valid ICSR?", "What is the difference between an adverse event and an adverse drug reaction?"],
    "Good Clinical Practice": ["What are the principles of ICH-GCP?", "What is informed consent and when must it be re-taken?"],
    "GMP": ["What is a deviation and how do you handle it?", "Explain ALCOA+ in documentation."],
    "Contract Drafting": ["What clauses must every service agreement have?", "How would you draft an indemnity clause in your client's favour?"],
    "Legal Research": ["How do you find the latest position of law on an issue?", "How do you distinguish a precedent that goes against your client?"],
    "Lesson Planning": ["How do you plan a lesson for a class with mixed abilities?", "How do you check whether students actually understood a topic?"],
    "Classroom Management": ["How do you handle a disruptive student?", "How do you keep a large class engaged?"],
}
GENERIC_TECH = ["Explain the most complex technical problem you solved end to end.", "How do you write code that is easy for others to maintain?"]
GENERIC_ROLE = ["Walk me through the hardest problem you solved in a project, internship or job.", "How do you make sure your work is accurate when deadlines are tight?"]
BEHAVIOURAL = [
    ("Tell me about a time you missed a deadline. What did you do?", "Ownership and honesty under pressure"),
    ("Describe a conflict with a teammate and how you resolved it.", "Collaboration and maturity"),
    ("Tell me about something you learned quickly to deliver a task.", "Learning agility"),
]
HR = [
    ("Tell me about yourself.", "Communication and a crisp narrative", "Present-Past-Future: current role, 1-2 highlights, why this role. 60-90 seconds."),
    ("What is your notice period and expected CTC?", "Logistics and negotiation maturity", "Be honest about notice; give a researched range, mention flexibility for the right role."),
    ("Why should we hire you?", "Fit with the JD", "Map 2-3 JD requirements to concrete proof from your resume."),
    ("Are you open to relocation and rotational shifts?", "Flexibility", "Be truthful; if conditional, explain the condition politely."),
]


def _fallback_prep(profile: dict, ats: dict) -> InterviewPrep:
    qs: list[InterviewQuestion] = []
    skills = [s for s in ats["matched_keywords"] + profile.get("skills", []) if s in TECH_BANK]
    for skill in list(dict.fromkeys(skills))[:4]:
        for i, q in enumerate(TECH_BANK[skill][:2 if len(qs) < 4 else 1]):
            qs.append(InterviewQuestion(category="Technical", difficulty="Medium" if i == 0 else "Hard", question=q,
                                        why_asked=f"Validates the depth behind '{skill}' on your resume",
                                        answer_hint="Define the concept, give a real example from your project, mention a trade-off."))
    tech = role_family(ats["target_role"]) in TECH_FAMILIES
    for q in (GENERIC_TECH if tech else GENERIC_ROLE)[: max(0, 5 - len(qs))]:
        qs.append(InterviewQuestion(category="Technical", difficulty="Medium", question=q, why_asked="Problem-solving depth",
                                    answer_hint="Context, constraints, your approach, alternatives considered, result."))
    for b in (profile.get("project_bullets") or profile.get("experience_bullets") or [])[:3]:
        short = b if len(b) < 110 else b[:107] + "..."
        if tech:
            q, hint = ("Walk me through the architecture and your exact contribution.",
                       "Problem, design choices and why, the hardest bug, measurable result, what you'd change at 10x scale.")
        else:
            q, hint = ("Walk me through what you did, how you approached it and the result.",
                       "The situation, your exact role, the steps you took and why, the result in numbers, what you'd do differently.")
        qs.append(InterviewQuestion(category="Project", difficulty="Medium", question=f"You wrote: \"{short}\". {q}",
                                    why_asked="Checks you actually did what you claim", answer_hint=hint))
    for q, why in BEHAVIOURAL[:2]:
        qs.append(InterviewQuestion(category="Behavioural", difficulty="Medium", question=q, why_asked=why,
                                    answer_hint="Use STAR: Situation, Task, Action (use 'I'), Result with a number + learning."))
    for q, why, hint in HR[:3]:
        qs.append(InterviewQuestion(category="HR", difficulty="Easy", question=q, why_asked=why, answer_hint=hint))
    gaps = ats["missing_keywords"][:3]
    default_focus = ["Core CS fundamentals", "Project deep-dive"] if tech else ["Core subject fundamentals", "Project deep-dive"]
    return InterviewPrep(focus_areas=(skills[:2] + gaps)[:5] or default_focus, questions=qs)


async def prep(profile: dict, ats: dict, job_description: str, context: str) -> tuple[dict, bool]:
    user = (f"RETRIEVED PLAYBOOK:\n{context}\n\nTARGET ROLE: {ats['target_role']}\nSKILLS: {', '.join(profile.get('skills', []))}\n"
            f"YEARS: {profile.get('years_experience')}\nPROJECT/EXPERIENCE BULLETS:\n" +
            "\n".join(profile.get("project_bullets", [])[:6] + profile.get("experience_bullets", [])[:6]) +
            f"\nMISSING SKILLS: {', '.join(ats['missing_keywords'][:8])}\nJD:\n{job_description[:3000] or '(none)'}")
    result = await structured(InterviewPrep, PREP_SYSTEM, user, temperature=0.6)
    if result and result.questions:
        return result.model_dump(), True
    return _fallback_prep(profile, ats).model_dump(), False


# ---------------------------------------------------------------- mock interview

MOCK_SYSTEM = """You are conducting a live mock interview on 'Naukri Lagwa Do'.
Interviewer persona: {style}
Candidate target role: {role}. Candidate skills: {skills}.
After each candidate answer, evaluate it honestly (1-10), react briefly in character, give specific feedback,
outline a better answer, then ask the next question. Mix technical, project and HR questions. If the candidate
scored high, raise difficulty; if low, ask a simpler follow-up. {language} {guardrails}"""

REACTIONS = {
    "hr_uncle": {"high": "Very good, very good. Communication is clear.", "mid": "Okay, okay. A little more structure would help.", "low": "Hmm. Please elaborate properly."},
    "startup_founder": {"high": "Love it! You're someone who ships. 🔥", "mid": "Decent, but I want to hear more ownership.", "low": "Give me specifics. What did you actually do?"},
    "bigtech_panel": {"high": "Strong answer. Clear structure and trade-offs.", "mid": "Reasonable, but I'd like more depth on trade-offs.", "low": "Let's go deeper. That answer lacked specifics."},
}


def _heuristic_eval(question: str, answer: str, skills: list[str]) -> tuple[int, str]:
    words = len(answer.split())
    low = answer.lower()
    score = 3
    notes = []
    if 40 <= words <= 300:
        score += 2
    else:
        notes.append("Aim for 60-200 words (about 1-2 minutes spoken)." if words < 40 else "Too long; tighten to the key points.")
    if re.search(r"\d", answer):
        score += 2
    else:
        notes.append("Add a number: users, %, time saved, team size.")
    if re.search(r"\b(i built|i led|i designed|i implemented|i fixed|i created|i improved|i owned|i decided)\b", low):
        score += 1
    else:
        notes.append("Say what YOU did ('I designed...'), not just 'we'.")
    if any(w in low for w in ("result", "outcome", "impact", "learned", "reduced", "increased", "improved")):
        score += 1
    else:
        notes.append("Close with the result and what you learned (STAR).")
    on_topic = set(re.findall(r"[a-z]{5,}", question.lower())) & set(re.findall(r"[a-z]{5,}", low))
    if on_topic or any(s.lower() in low for s in skills):
        score += 1
    else:
        notes.append("Stay on the question; mention the concepts it asks about.")
    return min(score, 10), " ".join(notes) or "Well structured, specific and concise. Keep it up!"


async def evaluate(session: dict, answer: str) -> tuple[dict, bool]:
    interviewer = INTERVIEWERS[session["interviewer"]]
    question = session["turns"][-1]["question"]
    history: list[tuple[str, str]] = []
    for t in session["turns"]:
        history.append(("ai", t["question"]))
        if t.get("answer"):
            history.append(("human", t["answer"]))
    history.append(("human", answer))
    system = MOCK_SYSTEM.format(style=interviewer["style"], role=session["role"], skills=", ".join(session["skills"][:15]), language=LANGUAGE, guardrails=GUARDRAILS)
    result = await structured_chat(AnswerEvaluation, system, history, temperature=0.6)
    if result:
        return result.model_dump(), True

    score, feedback = _heuristic_eval(question, answer, session["skills"])
    band = "high" if score >= 8 else "mid" if score >= 5 else "low"
    asked = {t["question"] for t in session["turns"]}
    nxt = next((q for q in session["plan"] if q not in asked), "Do you have any questions for us?")
    return AnswerEvaluation(
        score=score, reaction=REACTIONS[session["interviewer"]][band], feedback=feedback,
        better_answer="Situation (1 line) -> Task (your responsibility) -> Action (2-3 specific steps you took, tech used) -> Result (a number + what you learned).",
        next_question=nxt,
    ).model_dump(), False


def build_plan(prep_data: dict, interviewer: str) -> list[str]:
    qs = prep_data.get("questions", [])
    order = {"hr_uncle": ["HR", "Project", "Behavioural", "Technical"],
             "startup_founder": ["Project", "Technical", "Behavioural", "HR"],
             "bigtech_panel": ["Technical", "Project", "Behavioural", "HR"]}[interviewer]
    plan = [q["question"] for cat in order for q in qs if q["category"] == cat]
    return ["Tell me about yourself."] + [q for q in plan if q != "Tell me about yourself."]


def final_report(session: dict) -> dict:
    scores = [t["evaluation"]["score"] for t in session["turns"] if t.get("evaluation")]
    avg = round(sum(scores) / len(scores), 1) if scores else 0
    if avg >= 8:
        verdict = "I can almost smell the offer letter! शाबाश 🎉"
    elif avg >= 6:
        verdict = "Selection is possible. A little more practice and it's yours."
    elif avg >= 4:
        verdict = "Prepare a bit more before the next round 💪"
    else:
        verdict = "No worries, practice makes placement. Try again!"
    return {"average": avg, "verdict": verdict, "answered": len(scores),
            "best": max(session["turns"], key=lambda t: (t.get("evaluation") or {}).get("score", 0))["question"] if scores else None}

