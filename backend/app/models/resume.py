"""Structured outputs produced by the candidate-side agents."""
from typing import Literal

from pydantic import BaseModel, Field


class CandidateProfile(BaseModel):
    name: str = Field(description="Full name of the candidate")
    email: str = ""
    phone: str = ""
    location: str = Field("", description="City, normalised (e.g. Bengaluru not Bangalore)")
    linkedin: str = ""
    github: str = ""
    years_experience: float = Field(0, description="Total professional experience in years; internships count as fractions")
    degrees: list[str] = []
    skills: list[str] = Field([], description="Technical and professional skills, canonical names")
    headline: str = Field("", description="One line professional headline, e.g. 'Final-year CSE student, MERN developer'")


class Improvement(BaseModel):
    section: str = Field(description="Resume section this applies to, e.g. Experience, Projects, Summary")
    issue: str = Field(description="What is wrong, in one short line")
    before: str = Field(description="Exact original line from the resume, or empty if something is missing")
    after: str = Field(description="Rewritten ATS-friendly version using action verb + metric. Never invent employers; use [X]% placeholders where numbers are unknown")
    why: str = Field(description="Why this rewrite works, one line")


class ResumeFeedback(BaseModel):
    headline: str = Field(description="One punchy line verdict in the persona's voice")
    summary: str = Field(description="2-3 sentence overall assessment")
    strengths: list[str] = Field(description="3-5 specific strengths")
    weaknesses: list[str] = Field(description="3-5 specific weaknesses")
    improvements: list[Improvement] = Field(description="4-6 concrete rewrites, highest impact first")
    keywords_to_add: list[str] = Field(description="Missing keywords to add truthfully")
    roast: list[str] = Field(description="3 funny but kind one-liners in the persona's voice about this resume")
    rewritten_summary: str = Field(description="A tailored 2-3 line professional summary the candidate can paste")


class InterviewQuestion(BaseModel):
    category: Literal["Technical", "Project", "Behavioural", "HR"]
    difficulty: Literal["Easy", "Medium", "Hard"]
    question: str
    why_asked: str = Field(description="What the interviewer is really checking")
    answer_hint: str = Field(description="How to structure a strong answer, specific to this candidate's resume")


class InterviewPrep(BaseModel):
    focus_areas: list[str] = Field(description="3-5 topics this candidate must revise")
    questions: list[InterviewQuestion] = Field(description="10-12 questions: ~5 technical, ~3 project deep-dive, ~2 behavioural, ~2 Indian HR round")


class Milestone(BaseModel):
    phase: str = Field(description="Time window, e.g. 'Month 1' or 'Weeks 1-4'")
    title: str
    goals: list[str]
    resources: list[str] = Field(description="Real, well-known free resources (official docs, NPTEL, freeCodeCamp, roadmap.sh, etc.)")
    project: str = Field(description="One portfolio project to build in this phase")


class CareerRoadmap(BaseModel):
    current_level: str
    target_role: str
    readiness: int = Field(ge=0, le=100, description="How ready the candidate is for the target role today")
    skill_gaps: list[str]
    milestones: list[Milestone] = Field(description="4 phases covering ~6 months")
    target_companies: list[str] = Field(description="Types/examples of Indian employers to target at the current level")
    salary_insight: str = Field(description="Rough, clearly-caveated LPA range for the target role and level in India")
    chai_tip: str = Field(description="One motivating desi-style closing tip")


class ProjectIdea(BaseModel):
    title: str = Field(description="Short, specific project name")
    pitch: str = Field(description="One or two lines: the problem solved and for whom (prefer a real Indian use case)")
    why_it_helps: str = Field(description="Which gap in THIS resume the project closes, referencing the target role")
    skills_demonstrated: list[str] = Field(description="Canonical skill names the project proves; include at least one the resume lacks")
    features: list[str] = Field(description="3-5 concrete features that make it more than a tutorial clone")
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    timeline: str = Field(description="Realistic build time, e.g. '2-3 weeks'")
    resume_bullet: str = Field(description="Bullet the candidate can add once built, with [X] placeholders for unknown metrics")


class ProjectPlan(BaseModel):
    projects: list[ProjectIdea] = Field(description="3-4 project ideas, highest impact first")
    portfolio_tip: str = Field(description="One line on presenting the projects (README, deploy link, demo video)")


class ActionItem(BaseModel):
    priority: int = Field(ge=1, description="1 = do first")
    category: Literal["Resume", "Skill", "Project", "Application"]
    title: str = Field(description="Imperative, specific action, e.g. 'Add metrics to the 3 internship bullets'")
    detail: str = Field(description="How to do it and why it matters for this resume")
    effort: Literal["Low", "Medium", "High"]
    impact: Literal["Low", "Medium", "High"]


class ActionPlan(BaseModel):
    verdict: str = Field(description="2-3 sentence overall assessment of the profile for the target role")
    top_actions: list[ActionItem] = Field(description="5-7 actions across resume, skills, projects and applications, ordered by priority")
    this_week: list[str] = Field(description="2-3 things the candidate can finish in the next 7 days")


class AnswerEvaluation(BaseModel):
    score: int = Field(ge=1, le=10)
    reaction: str = Field(description="Short in-character reaction of the interviewer persona")
    feedback: str = Field(description="What was good and what was missing, specific")
    better_answer: str = Field(description="A model answer outline in 3-4 lines")
    next_question: str = Field(description="The next interview question, adapting difficulty to performance")
