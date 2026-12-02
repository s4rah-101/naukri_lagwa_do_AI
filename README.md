# Naukri Lagwa Do: Agentic AI Resume Analyzer

Upload a resume PDF and a team of AI agents analyzes it and tells you what to do next:

- **Projects that would strengthen the resume:** 2–4 portfolio projects, each chosen to prove a skill your resume is missing, with features, timeline and a ready-to-use resume bullet.
- **Skills and technologies to learn:** a skill-gap analysis for your target role and a 6-month roadmap with free resources.
- **Overall recommendations:** one prioritized action plan (impact vs. effort) plus a "do this week" list, built by merging every agent's findings.
- Also: an explainable ATS score, line-by-line rewrites of weak bullets, personalised interview questions and an adaptive mock interview.

The frontend is React + Vite and the backend is a FastAPI service running a **LangGraph multi-agent workflow** with **RAG** over a ChromaDB knowledge base. It runs fully offline (no API key needed) using deterministic fallbacks; add a Gemini key for LLM-generated output.

## How it works

```text
PDF → Resume Parser → ATS Scorer → Knowledge Retriever (RAG)
                                        │
            ┌──────────────┬────────────┼──────────────┬───────────────────────┐
        ATS Coach   Interview Coach  Career Strategist  Project Recommender (ReAct + tools)
            └──────────────┴────────────┼──────────────┴───────────────────────┘
                                        ▼
                               Quality Reviewer  ──issues?──▶  Reviser ─┐
                                        ▲                               │
                                        └───────────────────────────────┘
                                        │ passed
                                        ▼
                                   Synthesizer → Action Plan
                                        ▼
                                   Resume Builder → Your Ideal Resume
```

| Bootcamp concept | Where it shows up |
| --- | --- |
| **LLMs** | Gemini via LangChain for parsing, coaching, roadmap, projects and synthesis ([`agents/llm.py`](backend/app/agents/llm.py)) |
| **Prompt engineering** | Per-agent role prompts, labelled context sections, shared anti-hallucination guardrails, personas, critique-in-prompt revision |
| **Structured output** | Every agent returns a Pydantic model ([`models/resume.py`](backend/app/models/resume.py)) |
| **RAG** | Curated career knowledge → heading-aware chunks → local MiniLM embeddings → ChromaDB, with per-agent queries and visible citations ([`rag/`](backend/app/rag/)) |
| **Agents** | Nine single-responsibility nodes ([`agents/`](backend/app/agents/)) |
| **Tool use / ReAct** | The Project Recommender decides which of four tools to call (role requirements, resume lookup, knowledge search, project catalogue) before answering ([`project_agent.py`](backend/app/agents/project_agent.py)) |
| **Workflows** | LangGraph state graph: sequential chain, parallel fan-out, join, conditional edge and a cycle ([`coordinator.py`](backend/app/agents/coordinator.py)) |
| **Reflection** | A critic checks for fabricated quotes, redundant skills and projects that close no gap; failing agents are re-run with the critique ([`review_agent.py`](backend/app/agents/review_agent.py)) |
| **Evaluation** | Deterministic ATS scoring and offline unit tests, including one that injects a hallucination and asserts the loop removes it ([`tests/`](backend/tests/)) |

**[ARCHITECTURE.md](ARCHITECTURE.md)** explains each of these in depth, along with the design decisions and trade-offs. In the app, the **🤖 Agents & RAG** tab shows the live trace: which agent ran, on which engine, how long it took, which tools were called and which knowledge chunks grounded it.

## Run locally

Requirements: Node.js 20+, Python 3.10+.

1. Start the API:

   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env      # optionally add GOOGLE_API_KEY
   uvicorn app.main:app --reload --port 8000
   ```

2. Start the website in another terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

3. Open http://localhost:5173 and sign in with the demo **Candidate** account. Upload a resume, or try [`backend/sample_data/rahul_gupta_fresher.pdf`](backend/sample_data/rahul_gupta_fresher.pdf). The report opens on the **Action Plan** tab.

4. Run the tests (offline, about 1 second after the embedding model loads):

   ```powershell
   cd backend
   python -m unittest discover tests -v
   ```

| Setting (`backend/.env`) | Default | Purpose |
| --- | --- | --- |
| `GOOGLE_API_KEY` | empty | Enables Gemini. Empty runs every agent on its deterministic fallback |
| `LLM_MODEL` | `gemini-2.5-flash` | Chat model |
| `MONGO_URI` | empty | Optional MongoDB. Empty stores JSON files in `backend/data/` |
| `JWT_SECRET` | dev value | Set a unique secret outside local development |

## Deployment

The frontend runs on Vercel, the API on Render and data in MongoDB Atlas.

1. **MongoDB Atlas:** create a free M0 cluster and a database user, allow access from `0.0.0.0/0`, and copy the `mongodb+srv://` connection string.
2. **Render (API):** New → Blueprint → select this repo. `render.yaml` installs the slim `backend/requirements-render.txt` (no PyTorch; embeddings run the same MiniLM model on ONNX Runtime so it fits the free 512 MB instance). Enter `GOOGLE_API_KEY`, `MONGO_URI`, and `CORS_ORIGINS` (your Vercel URL). Check `https://<service>.onrender.com/api/health`.
3. **Vercel (frontend):** import the repo, set **Root Directory** to `frontend`, and add `VITE_API_URL=https://<service>.onrender.com`. `frontend/vercel.json` handles the Vite build and client-side routes.

On the free plan Render sleeps after 15 idle minutes (the first request then takes about a minute) and its disk is temporary: the knowledge base is re-indexed on each start, while users, jobs and analyses persist in Atlas.

## Project structure

```text
backend/app/
  agents/        coordinator (LangGraph), parser, ATS coach, interview, career, project (ReAct),
                 reviewer (critic), synthesizer, shared LLM client
  rag/           embeddings, ChromaDB store, retriever, knowledge/*.md corpus
  services/      PDF/DOCX parsing, profile extraction, deterministic ATS scoring, skill taxonomy
  models/        Pydantic schemas for every agent's structured output
  routers/       FastAPI endpoints
backend/tests/   offline workflow tests
frontend/src/
  pages/Candidate/report/   Action Plan, ATS, Fixes, Projects, Roadmap, Interview, Agents tabs
```

The same platform also has recruiter screening and placement-cell analytics, built on the same agents and RAG store.

## Limitations

This is career-coaching software, not a hiring decision system. ATS scores are heuristic indicators, not predictions of outcomes. AI suggestions can be wrong: verify every edit, skill, resource and salary figure, and never add skills or metrics that don't reflect your real experience. Scanned (image-only) PDFs are not OCR-processed. When an LLM is enabled, resume text is sent to the configured model provider. Embeddings always run locally.
