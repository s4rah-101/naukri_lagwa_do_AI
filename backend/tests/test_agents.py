"""Offline tests for the candidate workflow. Run from backend/:  python -m unittest discover tests -v"""
import asyncio
import unittest
from pathlib import Path
from unittest import mock

from app.config import settings

settings.google_api_key = ""  # force the deterministic engines so tests are reproducible and free

from app.agents import ats_agent, coordinator, project_agent, review_agent  # noqa: E402
from app.services import persona_tests  # noqa: E402
from app.services.ats_service import score_resume  # noqa: E402
from app.services.resume_parser import heuristic_profile as parse_resume  # noqa: E402

SAMPLES = Path(__file__).resolve().parents[1] / "sample_data"
FRESHER = (SAMPLES / "rahul_gupta_fresher.txt").read_text("utf-8")
FABRICATED = "Led a team of 40 engineers at Google to launch Gmail"


def run(text=FRESHER, role=""):
    return asyncio.run(coordinator.analyze_candidate(text, role, "", "hr_didi"))


class PipelineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = run()

    def test_produces_every_report_section(self):
        for key in ("profile", "ats", "feedback", "interview", "roadmap", "projects", "review", "plan", "ideal_resume",
                    "sources", "trace"):
            self.assertIn(key, self.result)

    def test_trace_follows_graph_order(self):
        agents = [t["agent"] for t in self.result["trace"]]
        self.assertEqual(agents[:3], ["Resume Parser", "ATS Scorer", "Knowledge Retriever"])
        self.assertEqual(set(agents[3:7]), {"ATS Coach", "Interview Coach", "Career Strategist", "Project Recommender"})
        self.assertEqual(agents[-3:], ["Quality Reviewer", "Synthesizer", "Resume Builder"])

    def test_projects_close_real_gaps(self):
        have = set(self.result["profile"]["skills"])
        ideas = self.result["projects"]["projects"]
        self.assertGreaterEqual(len(ideas), 2)
        for p in ideas:
            self.assertTrue(set(p["skills_demonstrated"]) - have, f"{p['title']} only uses skills the candidate has")

    def test_plan_is_prioritised_and_covers_categories(self):
        actions = self.result["plan"]["top_actions"]
        self.assertEqual([a["priority"] for a in actions], list(range(1, len(actions) + 1)))
        self.assertTrue({"Resume", "Skill", "Project"} <= {a["category"] for a in actions})

    def test_rag_sources_are_cited(self):
        self.assertTrue(self.result["sources"])
        self.assertTrue({"feedback", "interview", "roadmap"} <= {s["used_by"] for s in self.result["sources"]})


class ReviewerTest(unittest.TestCase):
    def setUp(self):
        self.profile = parse_resume(FRESHER)
        self.ats = score_resume(FRESHER, self.profile)

    def test_fuzzy_quote_matching(self):
        line = next(l for l in FRESHER.splitlines() if len(l.split()) > 6).strip(" -•")
        self.assertTrue(review_agent.quoted_in_resume(line, FRESHER))
        self.assertTrue(review_agent.quoted_in_resume(line.upper() + " ", FRESHER))
        self.assertFalse(review_agent.quoted_in_resume(FABRICATED, FRESHER))

    def test_flags_and_sanitizes_bad_outputs(self):
        skill = self.profile["skills"][0]
        feedback = {"improvements": [{"before": FABRICATED, "after": "x"}], "keywords_to_add": [skill]}
        roadmap = {"skill_gaps": [skill], "milestones": [{}]}
        projects = {"projects": [{"title": "Todo", "skills_demonstrated": [skill]}]}
        result = review_agent.review(FRESHER, self.profile, feedback, roadmap, projects)
        self.assertFalse(result["passed"])
        self.assertEqual(result["revise"], ["ats_coach", "projects", "roadmap"])
        self.assertIn("grounded_quote", review_agent.critique_for("ats_coach", result))

        fb, rm, pj = review_agent.sanitize(FRESHER, self.profile, feedback, roadmap, projects)
        self.assertEqual((fb["improvements"], fb["keywords_to_add"], rm["skill_gaps"]), ([], [], []))

    def test_conditional_edge(self):
        failed = {"review": {"passed": False}}
        self.assertEqual(coordinator.route_after_review({**failed, "revisions": 0}), "revise")
        self.assertEqual(coordinator.route_after_review({**failed, "revisions": coordinator.MAX_REVISIONS}), "synthesize")
        self.assertEqual(coordinator.route_after_review({"review": {"passed": True}, "revisions": 0}), "synthesize")


class ReflectionLoopTest(unittest.TestCase):
    def test_hallucinated_rewrite_triggers_revision_and_is_removed(self):
        real_coach = ats_agent.coach

        async def hallucinating_coach(*args, **kwargs):
            fb, used = await real_coach(*args, **kwargs)
            fb["improvements"].insert(0, {"section": "Experience", "issue": "x", "before": FABRICATED, "after": "y", "why": "z"})
            return fb, used

        with mock.patch.object(ats_agent, "coach", hallucinating_coach):
            result = run()
        agents = [t["agent"] for t in result["trace"]]
        self.assertEqual(agents.count("Quality Reviewer"), 2)
        self.assertIn("Reviser", agents)
        self.assertEqual(result["revisions"], 1)
        self.assertTrue(result["review"]["passed"])
        self.assertNotIn(FABRICATED, [i["before"] for i in result["feedback"]["improvements"]])


class ProjectAgentTest(unittest.TestCase):
    def test_set_cover_prefers_on_role_projects(self):
        picks = project_agent.catalogue_matches(["Kotlin", "Android", "Firebase"], "Android Developer", [])
        self.assertEqual(picks[0]["title"], "Offline-first Expense Splitter App")

    def test_tools_ground_the_react_agent(self):
        profile = parse_resume(FRESHER)
        sources = []
        tools = {t.name: t for t in project_agent._tools(profile, FRESHER, sources)}
        skill = profile["skills"][0]
        self.assertIn("Listed in skills: True", tools["check_resume"].invoke({"skill_or_topic": skill}))
        self.assertIn(f"{skill} (has)", tools["get_role_requirements"].invoke({"role": "Full Stack Developer"})
                      + tools["get_role_requirements"].invoke({"role": "Backend Developer"}))
        self.assertTrue(tools["search_career_knowledge"].invoke({"query": "projects for freshers"}))
        self.assertTrue(sources and sources[0]["used_by"] == "projects")

    def test_react_loop_runs_tools_then_returns_structured_plan(self):
        """Scripted model: call tools over two turns, then answer via the ProjectPlan tool."""
        from langchain_core.language_models.fake_chat_models import FakeMessagesListChatModel
        from langchain_core.messages import AIMessage

        class ScriptedModel(FakeMessagesListChatModel):
            def bind_tools(self, tools, **kwargs):
                return self

        idea = {"title": "Kirana App", "pitch": "p", "why_it_helps": "w", "skills_demonstrated": ["React"],
                "features": ["a"], "difficulty": "Intermediate", "timeline": "3 weeks", "resume_bullet": "Built [X]"}
        model = ScriptedModel(responses=[
            AIMessage("", tool_calls=[{"name": "get_role_requirements", "args": {"role": "Full Stack Developer"}, "id": "1"}]),
            AIMessage("", tool_calls=[{"name": "search_career_knowledge", "args": {"query": "full stack projects"}, "id": "2"}]),
            AIMessage("", tool_calls=[{"name": "ProjectPlan", "args": {"projects": [idea], "portfolio_tip": "deploy"}, "id": "3"}]),
        ])
        sources = []
        with mock.patch.object(project_agent, "get_llm", lambda temperature: model):
            plan, calls = asyncio.run(project_agent._react(parse_resume(FRESHER), FRESHER, "go", sources))
        self.assertEqual([p.title for p in plan.projects], ["Kirana App"])
        self.assertEqual([c["tool"] for c in calls], ["get_role_requirements", "search_career_knowledge"])
        self.assertTrue(sources)


class PersonaTest(unittest.TestCase):
    """Each character must run a different test, not just speak in a different voice."""

    @classmethod
    def setUpClass(cls):
        cls.profile = parse_resume(FRESHER)
        cls.ats = score_resume(FRESHER, cls.profile)
        cls.tests = {p: persona_tests.run(p, FRESHER, cls.profile, cls.ats) for p in ("hr_didi", "mummy", "sharma_ji", "bhaiya")}

    def test_every_persona_runs_its_own_kind_of_test(self):
        kinds = {p: t["kind"] for p, t in self.tests.items()}
        self.assertEqual(kinds, {"hr_didi": "skim", "mummy": "relatives", "sharma_ji": "comparison", "bhaiya": "referral"})
        self.assertEqual(len({t["title"] for t in self.tests.values()}), 4)

    def test_scores_are_bounded_and_verdicts_present(self):
        for t in self.tests.values():
            self.assertTrue(0 <= t["score"] <= 100)
            self.assertIn(t["verdict"]["tone"], {"good", "warn", "bad"})

    def test_checks_differ_between_personas(self):
        labels = [frozenset(c["label"] for c in t["checks"]) for p, t in self.tests.items() if p != "sharma_ji"]
        self.assertEqual(len(set(labels)), 3)
        self.assertTrue(all(r["winner"] in {"you", "son", "tie"} for r in self.tests["sharma_ji"]["rows"]))

    def test_referral_hacks_follow_failed_checks(self):
        t = self.tests["bhaiya"]
        failed = [c for c in t["checks"] if not c["passed"]]
        self.assertEqual(len(t["hacks"]), min(4, len(failed)))

    def test_brag_list_only_holds_quantified_lines(self):
        from app.services.ats_service import METRIC_RX
        self.assertTrue(all(METRIC_RX.search(b) for b in self.tests["mummy"]["brag"]))

    def test_comparison_uses_the_benchmark(self):
        easy = persona_tests.run("sharma_ji", FRESHER, self.profile, self.ats, benchmark=0)
        self.assertEqual(easy["rows"][0]["winner"], "you")

    def test_deployed_link_is_not_confused_with_github(self):
        def live(text):
            checks = persona_tests.referral_test(text, self.profile, self.ats)["checks"]
            return next(c["passed"] for c in checks if c["label"] == "Live demo link")

        repo = "Code: https://github.com/rahul/kirana-app\nhttps://linkedin.com/in/rahul"
        self.assertFalse(live(repo))
        self.assertTrue(live(repo + "\nDemo: https://kirana.vercel.app"))

    def test_fallback_coach_orders_weaknesses_by_persona_focus(self):
        first = {}
        for p in ("hr_didi", "bhaiya"):
            fb, _ = asyncio.run(ats_agent.coach(FRESHER, self.profile, self.ats, p, "", ""))
            first[p] = fb["weaknesses"]
        self.assertNotEqual(first["hr_didi"], first["bhaiya"])

    def test_pipeline_stores_persona_test(self):
        result = asyncio.run(coordinator.analyze_candidate(FRESHER, "", "", "bhaiya"))
        self.assertEqual(result["persona_test"]["kind"], "referral")


ROLE_SAMPLES = {
    "Mechanical Design Engineer": """Arjun Patil | arjun.patil@gmail.com | +91 98765 43210
EDUCATION
B.E. Mechanical Engineering, COEP Pune, 2024, CGPA 8.1
SKILLS
AutoCAD, SolidWorks, CATIA V5, ANSYS Workbench, GD&T, Engineering Drawing, MATLAB, MS Office
PROJECTS
Designed a lightweight brake lever in SolidWorks and validated it with FEA in ANSYS, cutting weight by 18%.
Prepared manufacturing drawings with GD&T for a two-wheeler bracket during internship at Bajaj Auto.""",
    "Civil / Site Engineer": """Sneha Reddy | sneha.reddy@gmail.com
EDUCATION
B.Tech Civil Engineering, JNTU Hyderabad, 2023
SKILLS
AutoCAD, STAAD Pro, ETABS, Quantity Estimation, BOQ, Surveying with Total Station, MS Project, Excel
EXPERIENCE
Site Engineer Trainee, L&T Construction: supervised RCC work for a G+12 tower, prepared bar bending schedule and daily progress reports.""",
    "Accountant / Finance Executive": """Priya Sharma | priya.sharma@gmail.com | Jaipur
EDUCATION
B.Com, University of Rajasthan, 2024. CA Inter (Group 1 cleared)
SKILLS
Tally Prime, GST returns (GSTR-1, GSTR-3B), TDS, Bank Reconciliation, Accounts Payable, MS Excel
EXPERIENCE
Articleship at Mehta & Co. Chartered Accountants: handled bookkeeping and GST filing for 25 clients and assisted in statutory audit.""",
    "Digital Marketing Executive": """Rohan Mehta | rohan.mehta@gmail.com
EDUCATION
BBA, Christ University, 2024
SKILLS
SEO, Google Ads, Meta Ads, Social Media Marketing, Google Analytics (GA4), Canva, Content Writing, Email Marketing (Mailchimp)
EXPERIENCE
Marketing Intern, a D2C skincare brand: ran Instagram campaigns that grew followers 40% and cut cost per lead by 25%.""",
    "HR Executive / Recruiter": """Neha Gupta | neha.gupta@gmail.com
EDUCATION
MBA (HR), Symbiosis, 2024
SKILLS
Talent Acquisition, End-to-end recruitment, Employee Onboarding, Employee Engagement, Payroll processing, Keka HRMS, Labour Laws, MS Excel
EXPERIENCE
HR Intern, TeamLease: closed 30 positions in 2 months and cut time-to-hire by 20%.""",
    "Electronics / Embedded Engineer": """Karthik S | karthik.s@gmail.com
EDUCATION
B.E. Electronics and Communication Engineering (ECE), PSG Tech, 2024
SKILLS
Languages: C, Embedded C, Python
Microcontrollers (STM32, 8051), Arduino, PCB Design (KiCad), IoT, RTOS
PROJECTS
Built an IoT water-tank monitor on ESP32 with a custom PCB; reduced overflow wastage by 30% in a housing society.""",
    "Clinical Research / Pharmacovigilance Associate": """Aisha Khan | aisha.khan@gmail.com
EDUCATION
B.Pharm, Jamia Hamdard, 2024
SKILLS
Pharmacovigilance, ICSR case processing, ICH-GCP, Clinical trials, Regulatory Affairs, Medical Writing, MS Office
EXPERIENCE
Intern, a CRO: processed 120 adverse event cases and drafted narratives within reporting timelines.""",
    "Legal Associate": """Vikram Singh | vikram.singh@gmail.com
EDUCATION
BA LLB (Hons), National Law University Delhi, 2024
SKILLS
Legal Research (SCC Online, Manupatra), Contract Drafting, Corporate Law, Litigation, Compliance, Intellectual Property
EXPERIENCE
Intern, Khaitan & Co: drafted 15 commercial agreements and research memos on the Companies Act.""",
    "Graduate / Management Trainee": """Amit Verma | amit.verma@gmail.com
EDUCATION
B.A. (Economics), Delhi University, 2024
SKILLS
Communication, MS Office, Excel, Teamwork, Problem Solving, Time Management
ACTIVITIES
Organised the college cultural fest with a team of 20 volunteers and 1,500 attendees.""",
}


class RoleDetectionTest(unittest.TestCase):
    def test_detects_roles_beyond_computer_science(self):
        for expected, text in ROLE_SAMPLES.items():
            with self.subTest(expected=expected):
                profile = parse_resume(text)
                self.assertEqual(score_resume(text, profile)["target_role"], expected)

    def test_cs_resume_still_gets_a_software_role(self):
        self.assertIn(score_resume(FRESHER, parse_resume(FRESHER))["target_role"],
                      {"Full Stack Developer", "Backend Developer", "Frontend Developer", "AI/ML Engineer"})

    def test_non_tech_report_avoids_software_advice(self):
        text = ROLE_SAMPLES["Civil / Site Engineer"]
        result = run(text)
        self.assertEqual(result["ats"]["target_role"], "Civil / Site Engineer")
        advice = str(result["roadmap"]) + str(result["projects"])
        for tech in ("Data Structures & Algorithms", "System Design", "CI/CD", "GitHub"):
            self.assertNotIn(tech, advice)
        self.assertNotIn("missing_github", [i["code"] for i in result["ats"]["issues"]])


class IdealResumeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = run()
        cls.ideal = cls.result["ideal_resume"]
        cls.text = cls.ideal["plain_text"]

    def test_applies_the_coach_rewrites(self):
        for imp in self.result["feedback"]["improvements"]:
            if imp["before"]:
                self.assertIn(imp["after"].rstrip("."), self.text)
                self.assertNotIn(imp["before"], self.text)

    def test_drops_outdated_details_and_cliches(self):
        low = self.text.lower()
        for junk in ("father's name", "date of birth", "marital status", "i hereby declare", "hobbies", "team player"):
            self.assertNotIn(junk, low)
        self.assertTrue(self.ideal["removed"])

    def test_keeps_real_facts_and_flags_missing_ones(self):
        self.assertIn("Amity University", self.text)
        self.assertIn("rahulgupta2002@gmail.com", self.text)
        self.assertIn("[linkedin.com/in/your-name]", self.text)
        self.assertNotIn(FABRICATED, self.text)
        sections = [s["title"] for s in self.ideal["sections"]]
        self.assertLess(sections.index("Education"), sections.index("Projects"))  # fresher layout

    def test_missing_keywords_are_marked_as_suggestions(self):
        skills = next(s for s in self.ideal["sections"] if s["kind"] == "skills")
        suggested = [i for g in skills["groups"] if g["suggested"] for i in g["items"]]
        have = {s.lower() for s in self.result["profile"]["skills"]}
        self.assertTrue(suggested)
        self.assertFalse(have & {s.lower() for s in suggested})

    def test_strong_bullets_are_left_alone(self):
        text = (SAMPLES / "ananya_iyer_fullstack.txt").read_text("utf-8")
        ideal = run(text)["ideal_resume"]
        bullets = [b for s in ideal["sections"] if s["kind"] == "entries" for e in s["entries"] for b in e["bullets"]]
        kept = [b for b in bullets if "42%" in b["original"]]
        self.assertTrue(kept and not kept[0]["changed"])
        self.assertNotIn("[metric]", " ".join(b["text"] for b in bullets if "1,200" in b["original"]))


if __name__ == "__main__":
    unittest.main()
