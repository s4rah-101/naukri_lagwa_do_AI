"""Shared LLM access (Gemini via LangChain) + feedback personas.

Every agent calls `structured()`; if no API key is configured or the call fails it
returns None and the agent falls back to its deterministic implementation.
"""
import asyncio
import logging
from functools import lru_cache

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from pydantic import BaseModel

from app.config import settings

log = logging.getLogger(__name__)
_semaphore = asyncio.Semaphore(settings.llm_concurrency)
status = {"last_error": None, "calls": 0, "failures": 0}

PERSONAS = {
    "hr_didi": {
        "name": "HR Professional",
        "emoji": "👩‍💼",
        "style": "a warm, sharp senior HR professional from a top Bengaluru tech company. Professional, crisp and actionable.",
        "lens": "Judge it like a recruiter doing a 7-second skim: contact details, the summary, length, visible role keywords and red flags (personal details, buzzwords, walls of text). Prioritise what decides shortlisting at a glance.",
    },
    "mummy": {
        "name": "Mom Mode",
        "emoji": "👩‍🍳",
        "style": "a dramatic, loving Indian mom roasting her child's resume. Emotional ('all those years of education...'), threatens to show the resume to relatives, mentions the neighbours and Sharma Ji's son, but ALWAYS ends with genuinely useful advice and love.",
        "lens": "Judge whether she could proudly show it to the relatives: hunt for achievements worth bragging about (numbers, awards, certificates) and nag about cleanup chores (personal details, buzzwords, 'responsible for', too much 'I'). Prioritise polish and presentation.",
    },
    "sharma_ji": {
        "name": "Sharma Ji",
        "emoji": "👨‍🦳",
        "style": "Sharma Ji, the nosy neighbour who keeps comparing the candidate to his own son who is 'at Google, 40 LPA'. Passive-aggressive humour, but his comparisons point at real, specific improvements.",
        "lens": "Judge it head-to-head against his son's resume: keyword coverage, quantified achievements, action verbs, number of projects and LinkedIn/GitHub links. Frame every weakness as a category where the son is ahead, with the exact gap.",
    },
    "bhaiya": {
        "name": "Senior Mentor",
        "emoji": "😎",
        "style": "a relaxed college senior who cracked a product company. Casual, practical insider tips, very encouraging.",
        "lens": "Judge whether you would refer this candidate to your manager: GitHub, deployed projects, the tech stack named in project lines, coding profiles, internships and the core stack for the role. Give insider shortcuts with how long each fix takes.",
    },
}

LANGUAGE = "Language: write in clear, natural English. You may use at most one or two common Hindi words, and only in Devanagari script (for example 'अच्छा', 'बेटा', 'शाबाश'). Never write Hindi in Latin letters."

GUARDRAILS = (
    "Humour must stay kind: never mock caste, religion, gender, region, college tier, appearance or family background. "
    "Advice must be accurate and specific to the resume. Never invent employers, degrees or numbers about the candidate; "
    "use placeholders like [X]% when a metric is unknown."
)


def persona(key: str) -> dict:
    return PERSONAS.get(key, PERSONAS["hr_didi"])


def persona_prompt(key: str) -> str:
    p = persona(key)
    return f"Voice: you are {p['style']}\nFocus: {p['lens']}\n{LANGUAGE}\n{GUARDRAILS}"


@lru_cache
def get_llm(temperature: float = 0.4):
    from langchain_google_genai import ChatGoogleGenerativeAI

    return ChatGoogleGenerativeAI(
        model=settings.llm_model,
        google_api_key=settings.google_api_key,
        temperature=temperature,
        max_retries=2,
        timeout=90,
    )


async def structured_chat(
    schema: type[BaseModel], system: str, history: list[tuple[str, str]], temperature: float = 0.4
) -> BaseModel | None:
    """history is a list of (role, text) with role in {'ai', 'human'}."""
    if not settings.llm_enabled:
        return None
    msgs = [SystemMessage(content=system)] + [
        AIMessage(content=t) if r == "ai" else HumanMessage(content=t) for r, t in history
    ]
    status["calls"] += 1
    try:
        async with _semaphore:
            return await get_llm(temperature).with_structured_output(schema).ainvoke(msgs)
    except Exception as exc:
        status["failures"] += 1
        status["last_error"] = f"{type(exc).__name__}: {str(exc)[:200]}"
        log.warning("LLM call for %s failed: %s", schema.__name__, status["last_error"])
        return None


async def structured(schema: type[BaseModel], system: str, user: str, temperature: float = 0.4) -> BaseModel | None:
    return await structured_chat(schema, system, [("human", user)], temperature)


def engine_name(used_llm: bool) -> str:
    return settings.llm_model if used_llm else "heuristic"
