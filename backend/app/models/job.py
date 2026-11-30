"""Structured outputs produced by the recruiter-side agents + request bodies."""
from typing import Literal

from pydantic import BaseModel, Field


class RecruiterNote(BaseModel):
    one_liner: str = Field(description="A witty, respectful one-line tagline about the candidate (desi recruiter banter)")
    summary: str = Field(description="3 line recruiter-ready summary of fit for this JD")
    strengths: list[str] = Field(description="2-4 strengths relative to the JD")
    concerns: list[str] = Field(description="1-3 gaps or risks relative to the JD")
    interview_focus: list[str] = Field(description="3 targeted questions to validate this candidate")
    recommendation: Literal["Strong Hire", "Hire", "Maybe", "No Hire"]


class ComparisonRow(BaseModel):
    dimension: str
    values: list[str] = Field(description="One short value per candidate, same order as given")
    best_index: int = Field(description="0-based index of the strongest candidate on this dimension, -1 if tie")


class Comparison(BaseModel):
    winner_index: int = Field(description="0-based index of the overall best fit")
    verdict: str = Field(description="2-3 line explanation of the choice, in a confident, fair hiring-panel voice")
    rows: list[ComparisonRow] = Field(description="5-7 dimensions: Skill match, Experience, Projects/Impact, Education, Risks, Culture/Communication signals")
    pick_if: list[str] = Field(description="One line per candidate: 'Pick X if you need ...'")


class PoolAnswer(BaseModel):
    answer: str = Field(description="Direct answer grounded only in the provided resume excerpts")
    candidates: list[str] = Field(description="Names of candidates relevant to the answer")


class CompareRequest(BaseModel):
    candidate_ids: list[str] = Field(min_length=2, max_length=4)


class AskRequest(BaseModel):
    question: str = Field(min_length=3, max_length=500)


class StatusUpdate(BaseModel):
    status: Literal["new", "shortlisted", "on_hold", "rejected"]
