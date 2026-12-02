# Resume Analyzer: Architecture and Design Notes

This document explains how the resume analyzer works, why it is built the way it is, and where each bootcamp concept (LLMs, prompting, structured output, RAG, agents, tool use, workflows, reflection, evaluation) lives in the code.

## 1. Product flow

A candidate uploads a resume PDF (DOCX and TXT also work), optionally picks a target role and pastes a job description, and chooses a feedback persona. The React app posts a multipart form to `POST /api/candidate/analyze`. FastAPI extracts the text, runs the **candidate workflow** (a LangGraph state graph of agents), saves the result and returns the report.

The report opens on **Action Plan**, the synthesized overall recommendations. The other tabs show the detail behind it:

| Tab | Produced by | Answers |
| --- | --- | --- |
| Action Plan | Synthesizer + Quality Reviewer | What should I do first, and why? |
| ATS Report | Deterministic ATS scorer | How does my resume score, and on what? |
| Sudhaar (Fixes) | ATS Coach | Which exact lines should I rewrite, and how? |
| Your Ideal Resume | Resume Builder | What does my resume look like with every fix applied? |
| Projects | Project Recommender (ReAct) | What should I build to strengthen the resume? |
| Career Roadmap | Career Strategist | Which skills should I learn, in what order? |
| Interview Prep / Mock Interview | Interview Coach | What will I be asked? |
| Agents & RAG | Workflow trace | Which agent did what, with which engine, grounded on which sources? |

## 2. The agentic workflow

Implemented in [`backend/app/agents/coordinator.py`](backend/app/agents/coordinator.py) as a LangGraph `StateGraph`.

```mermaid
flowchart TD
  S([PDF text]) --> P[Resume Parser]
  P --> A[ATS Scorer<br/><i>rules</i>]
  A --> R[Knowledge Retriever<br/><i>ChromaDB RAG</i>]
  R --> C[ATS Coach]
  R --> I[Interview Coach]
  R --> M[Career Strategist]
  R --> PR[Project Recommender<br/><i>ReAct + tools</i>]
  C & I & M & PR --> Q{Quality Reviewer<br/><i>critic</i>}
  Q -- issues found and<br/>revision budget left --> V[Reviser]
  V --> Q
  Q -- passed or<br/>budget spent --> Y[Synthesizer]
  Y --> B[Resume Builder]
  B --> E([Report])
```

### Patterns used

| Pattern | Where | Why |
| --- | --- | --- |
| **Sequential chain** | parse → score → retrieve | Each step needs the previous step's output (the score decides which knowledge to retrieve). |
| **Parallel fan-out** | retrieve → 4 specialists | The specialists are independent, so they run concurrently. Total latency is the slowest branch, not the sum. |
| **Join (fan-in)** | `g.add_edge([...4 specialists], "review")` | The reviewer must see every output at once to check them against each other (for example, that projects close the gaps the roadmap lists). |
| **Reflection / evaluator-optimizer loop** | review ⇄ revise | Generated advice is checked by a critic, and rejected outputs are regenerated with the critique in the prompt. |
| **Conditional routing** | `route_after_review` | Chooses between `revise` and `synthesize` from the critic's verdict and a revision budget (`MAX_REVISIONS = 1`). This bounds cost and prevents infinite loops. |
| **Tool-using agent (ReAct)** | Project Recommender | The model decides which tools to call and when to stop, instead of following a fixed script. |
| **Synthesis / aggregator** | Synthesizer | Turns four specialist reports into one prioritized plan, which is what the user actually needs. |

### Shared state

`CandidateState` is a `TypedDict` that every node reads and writes. Two fields use **reducers** so parallel branches can write to them without overwriting each other:

- `trace: Annotated[list, operator.add]`: each node appends `{agent, description, engine, ms}`, which renders as the timeline in the Agents tab.
- `sources: Annotated[list, operator.add]`: the retriever and the Project Recommender's search tool both append RAG citations.
- `engines: Annotated[dict, operator.or_]` records which engine (LLM model, heuristic or rules) handled each agent.

## 3. The agents

| Agent | File | LLM role | Offline fallback |
| --- | --- | --- | --- |
| Resume Parser | `resume_agent.py` | Extracts a `CandidateProfile` (structured output) | Regex/section heuristics in `services/resume_parser.py` |
| ATS Scorer | `services/ats_service.py` | **None, on purpose** | (always deterministic) |
| Knowledge Retriever | `rag/retriever.py` | None: embedding search | (always local) |
| ATS Coach | `ats_agent.py` | Persona feedback and grounded before/after rewrites (`ResumeFeedback`) | Rule-based bullet polishing and templated persona lines |
| Interview Coach | `interview_agent.py` | Personalised questions (`InterviewPrep`) and adaptive mock interview | Skill-indexed question bank |
| Career Strategist | `career_agent.py` | Skill gaps and a 6-month roadmap (`CareerRoadmap`) | Role profile gap analysis with curated resources |
| **Project Recommender** | `project_agent.py` | ReAct agent with 4 tools → `ProjectPlan` | Greedy set cover over a skill-tagged project catalogue |
| **Quality Reviewer** | `review_agent.py` | None: deterministic critic | (always deterministic) |
| **Synthesizer** | `synthesizer_agent.py` | Prioritised `ActionPlan` from all findings | Severity- and impact-ranked merge |
| **Resume Builder** | `ideal_resume_agent.py` | None: rebuilds the candidate's own resume from the reviewed rewrites, summary, keywords and top project, with [placeholders] for unknown facts | (always deterministic, so it can't invent facts) |

### Project Recommender: a tool-calling agent

Built with LangChain's `create_agent` (a LangGraph ReAct loop) and `ToolStrategy(ProjectPlan)` for the final structured answer. The system prompt tells the agent to research before answering, and it has four tools:

| Tool | What it gives the agent |
| --- | --- |
| `get_role_requirements(role)` | Core and bonus skills for the role, each marked *has* or *missing* for this candidate |
| `check_resume(skill_or_topic)` | Whether the resume already lists or demonstrates something, with the matching lines |
| `search_career_knowledge(query)` | RAG over the knowledge base; results are also recorded as citations |
| `suggest_catalogue_projects(skills, role)` | Vetted project templates to adapt rather than copy |

The tool calls the model actually made are stored in `tool_calls` and shown in the Agents tab. A `recursion_limit` of 12 caps the loop at about five tool calls.

Offline, `catalogue_matches` runs a **greedy set cover**: it repeatedly picks the on-role project that proves the most still-uncovered skill gaps. This gives a small, non-overlapping set of projects that together cover as many gaps as possible.

It computes its own skill gaps (from the role profile and ATS missing keywords) rather than waiting for the Career Strategist, so the two can run in parallel.

### Quality Reviewer: reflection with a deterministic critic

The critic checks properties that matter for trust and can be verified objectively:

| Check | Agent | Catches |
| --- | --- | --- |
| `grounded_quote` | ATS Coach | A "before" line that is not in the resume, meaning the model fabricated what the candidate wrote. Fuzzy matching (`difflib`, 0.85) also compares against adjacent-line joins, because PDF extraction wraps bullets. |
| `redundant_keyword` / `redundant_gap` | ATS Coach, Career Strategist | Telling the candidate to learn or add a skill they already list |
| `closes_gap` | Project Recommender | A project that proves none of the identified gaps |
| `enough_projects`, `unique`, `complete` | Projects, Roadmap | Thin or duplicated output |

If any check fails and the revision budget allows, the **Reviser** re-runs only the failing agents with the critique appended to their prompt ("A reviewer rejected your previous answer. Fix these problems: …"). It then calls `sanitize`, which drops any item that would still fail. Control returns to the reviewer, which re-checks and routes on to synthesis. Hallucinated quotes never reach the user, and the report shows how many checks ran and how many revisions happened.

**Why a rule-based critic rather than LLM-as-judge?** These checks have objectively correct answers, cost nothing, behave the same on every run, work offline and are unit-testable. An LLM judge for softer qualities, such as tone or specificity, is listed as an extension.

## 4. LLM usage and prompt engineering

- **Model access:** Gemini (`gemini-2.5-flash` by default) through `langchain-google-genai`, centralised in [`agents/llm.py`](backend/app/agents/llm.py). A semaphore caps concurrent calls. Failures are counted and surfaced on the health endpoint.
- **Role prompting:** each agent has its own system prompt defining its job in the pipeline ("You are the Project Recommender agent…").
- **Context injection:** prompts carry trusted facts as labelled sections (`ATS REPORT`, `RETRIEVED BEST PRACTICES`, `TARGET ROLE`, `SKILL GAPS`, `RESUME`), so the model can tell evidence apart from instructions.
- **Guardrails** (`GUARDRAILS` in `llm.py`) are shared by every agent: never invent employers, degrees or numbers, use `[X]%` placeholders for unknown metrics, and keep humour free of caste, religion, gender, region or college-tier jokes.
- **Personas:** the ATS Coach's voice (HR Didi, Mummy, Sharma Ji, Senior Bhaiya) is a style layer injected into the system prompt. The facts underneath stay the same.
- **Temperature by task:** 0.3 for synthesis (consistency), 0.4–0.5 for analysis, 0.6–0.7 for creative rewrites and persona voice.
- **Feedback prompting:** on revision, the critic's findings are appended as explicit corrections.

### Structured output

Every LLM call returns a Pydantic model ([`models/resume.py`](backend/app/models/resume.py)) via `with_structured_output` (or `ToolStrategy` for the ReAct agent). `Field(description=...)` text works as per-field instructions to the model, for example: "Exact original line from the resume, or empty if something is missing." Typed output is what lets the critic check outputs mechanically and the UI render them reliably.

## 5. Retrieval-augmented generation (RAG)

- **Corpus:** six curated Markdown files in [`backend/app/rag/knowledge/`](backend/app/rag/knowledge/): ATS guidelines, resume best practices, role roadmaps, interview playbook, Indian job-market notes and portfolio-project guidelines.
- **Chunking:** documents are split on `##` headings first (each chunk is one coherent topic and keeps its heading as metadata), then by `RecursiveCharacterTextSplitter` (700 chars, 120 overlap) if a section is long.
- **Embeddings:** `sentence-transformers/all-MiniLM-L6-v2`, running locally, so resume text is never sent to an embedding API.
- **Vector store:** ChromaDB (persistent, cosine). The index is rebuilt at startup only when an MD5 digest of the corpus changes.
- **Query construction:** the retriever writes a different query per downstream agent, built from the ATS result, for example `"How to fix resume issues: <top issues>. ATS keywords for <role>"` and `"<role> learning roadmap, skills <missing keywords>…"`. Retrieval is driven by what is wrong with this resume, not by a generic question.
- **Agentic RAG:** the Project Recommender can also query the store itself through `search_career_knowledge`, choosing its own queries.
- **Citations:** every retrieved chunk is returned with source, heading, similarity score and the agent that used it, and is listed in the Agents & RAG tab.

## 6. Design decisions and trade-offs

- **Rules for measurement, models for language.** The ATS score is deterministic and explainable across seven dimensions. LLMs never invent the score. They explain it and turn it into coaching. Scores are reproducible and the advice still reads naturally.
- **Graceful degradation.** Every LLM agent has a deterministic fallback, so the app runs end to end with no API key. Engine badges in the UI show whether each step used Gemini, a heuristic, rules or ChromaDB.
- **Bounded autonomy.** Agents can only read the resume, the knowledge base and the role catalogue. They cannot take external actions. The ReAct loop has a step cap and the reflection loop has a revision budget.
- **Revise only what failed.** The Reviser re-runs only the flagged agents, so one bad rewrite does not cost four LLM calls.
- **Parallelism where it is safe.** The four specialists share inputs but not outputs, so they fan out. The reviewer and synthesizer need everything, so they come after the join.
- **Local-first, simple persistence.** Local embeddings, ChromaDB on disk and optional JSON-file storage keep setup to `pip install` and `npm install`. MongoDB is enabled with `MONGO_URI`.

## 7. Evaluation and testing

[`backend/tests/test_agents.py`](backend/tests/test_agents.py) runs offline and deterministically (`python -m unittest discover tests -v`):

- The full graph produces every report section, in the expected node order.
- Every recommended project proves at least one skill the candidate lacks.
- The action plan is prioritised and spans resume, skill and project actions.
- RAG citations are present for each consuming agent.
- The critic flags fabricated quotes and redundant skills, and `sanitize` removes them.
- The conditional edge routes to `revise` or `synthesize` correctly.
- **End-to-end reflection:** a deliberately hallucinating ATS Coach is injected. The test asserts that the reviewer runs twice, the Reviser runs once and the fabricated line is absent from the final report.
- The ReAct tools return grounded answers and record citations.
- **ReAct loop wiring:** a scripted fake chat model calls tools over two turns and then answers with `ProjectPlan`. The test asserts that the tools executed, the calls were logged and the structured plan was parsed, with no API key needed.

## 8. Bootcamp concept map

| Concept | Implementation |
| --- | --- |
| LLMs | Gemini via LangChain, shared client, concurrency limit, failure accounting |
| Prompt engineering | Role prompts, labelled context sections, shared guardrails, personas, task-specific temperature, critique-in-prompt revision |
| Structured output | Pydantic schemas with field-level instructions; `with_structured_output` and `ToolStrategy` |
| RAG | Curated corpus, heading-aware chunking, local MiniLM embeddings, ChromaDB, per-agent query construction, citations |
| Agents | Nine nodes with single responsibilities and typed contracts |
| Tool use / ReAct | Project Recommender with four tools via `create_agent` |
| Workflows | LangGraph: sequential chain, parallel fan-out, join, conditional edge, cycle, reducers |
| Reflection | Quality Reviewer → Reviser loop with a bounded budget |
| Multi-agent synthesis | Synthesizer merges specialist outputs into one plan |
| Evaluation | Deterministic ATS scoring, rule-based critic, offline unit tests including an injected-hallucination test |
| Observability | Per-node trace with engine and latency, tool-call log and RAG sources in the UI |

## 9. Extension ideas

- LLM-as-judge for subjective quality (specificity, tone), added alongside the rule-based critic.
- OCR for scanned PDFs, with an extraction-confidence score.
- A labelled evaluation set of synthetic resumes measuring retrieval recall@k and critic catch rate.
- Thumbs-up/down feedback on suggestions to tune prompts and retrieval.
- Streaming the graph's progress to the UI as each agent finishes.
- Retention and deletion controls before using real candidate data.
