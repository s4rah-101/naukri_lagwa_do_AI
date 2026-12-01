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
        for key in ("profile", "ats", "feedback", "interview", "roadmap", "projects", "review", "plan", "sources", "trace"):
            self.assertIn(key, self.result)

    def test_trace_follows_graph_order(self):
        agents = [t["agent"] for t in self.result["trace"]]
        self.assertEqual(agents[:3], ["Resume Parser", "ATS Scorer", "Knowledge Retriever"])
        self.assertEqual(set(agents[3:7]), {"ATS Coach", "Interview Coach", "Career Strategist", "Project Recommender"})
        self.assertEqual(agents[-2:], ["Quality Reviewer", "Synthesizer"])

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


if __name__ == "__main__":
    unittest.main()
