<div align="center">

# Naukri Lagwa Do

### An agentic AI resume analyzer and career coach

Upload a resume. A team of AI agents scores it, rewrites the weak lines, suggests projects that close your skill gaps, and hands you a plan you can start this week.

**[🚀 Try the live demo](https://naukri-lagwa-do-ai.vercel.app)**

![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-multi--agent-1C3C3C)
![Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4?logo=googlegemini&logoColor=white)
![ChromaDB](https://img.shields.io/badge/ChromaDB-RAG-FF6F00)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)

<img src="docs/screenshots/landing.webp" alt="Naukri Lagwa Do landing page" width="900">

</div>

---

## Contents

- [Live demo](#live-demo)
- [What you get](#what-you-get)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Limitations](#limitations)

---

## Live demo

**Website:** https://naukri-lagwa-do-ai.vercel.app

No sign-up needed. On the login page, pick a portal and click **Explore the demo account**:

| Portal | What you can do |
| --- | --- |
| 🎓 **Candidate** | Upload a resume and get the full report. To try it quickly, use [`rahul_gupta_fresher.pdf`](backend/sample_data/rahul_gupta_fresher.pdf) |
| 💼 **Recruiter** | Paste a job description, upload up to 25 resumes and get a ranked shortlist |
| 📊 **Placement Cell** | See college-wide analytics: score bands, common mistakes and skill demand |

> [!NOTE]
> The API runs on Render's free plan, which sleeps after 15 idle minutes. The first request after that takes about a minute while it wakes up.

---

## What you get

| | Feature | What it tells you |
| --- | --- | --- |
| ✅ | **Action Plan** | One prioritized to-do list (impact vs. effort) plus a "this week" checklist |
| 📊 | **ATS Report** | A 0–100 score across 7 explainable dimensions, with the issues an ATS would flag |
| 🔧 | **Fixes** | Line-by-line before/after rewrites of your weakest bullets |
| 📄 | **Your Ideal Resume** | Your own resume with every fix applied, ready to copy, download or print |
| 🛠️ | **Projects** | 2–4 portfolio projects, each chosen to prove a skill you're missing |
| 🗺️ | **Career Roadmap** | Skill gaps, where to apply, salary ranges and a 6-month plan with free resources |
| 📝 | **Interview Prep** | Personalized questions and an adaptive mock interview |
| 🎭 | **Personas** | Feedback from HR Didi, Mummy, Sharma Ji or Senior Bhaiya, each with its own test |
| 🤖 | **Agents & RAG** | A live trace of which agent ran, on which engine, how long it took and what it cited |

Every AI step has an offline fallback, so the app works end to end without an API key.

---

## Screenshots

### Candidate portal

Upload a resume and choose who reviews it:

<img src="docs/screenshots/candidate-dashboard.webp" alt="Upload box and reviewer personas" width="500">

### The report

The report opens with your score, a verdict from the persona you picked, and how far you are from the top 10% of resumes:

![Report overview with ATS score and persona verdict](docs/screenshots/report-overview.webp)

<table>
  <tr>
    <td width="50%"><b>✅ Action Plan</b><br>Every agent's findings merged into one ranked list<br><br><img src="docs/screenshots/tab-action-plan.webp" alt="Action Plan tab"></td>
    <td width="50%"><b>📊 ATS Report</b><br>Seven scored dimensions, a radar chart and keyword matches<br><br><img src="docs/screenshots/tab-ats.webp" alt="ATS Report tab"></td>
  </tr>
  <tr>
    <td><b>🔧 Fixes</b><br>Persona feedback, strengths, weaknesses and rewrites<br><br><img src="docs/screenshots/tab-fixes.webp" alt="Fixes tab"></td>
    <td><b>📄 Your Ideal Resume</b><br>Your resume rebuilt, with every change explained<br><br><img src="docs/screenshots/tab-ideal-resume.webp" alt="Your Ideal Resume tab"></td>
  </tr>
  <tr>
    <td><b>🛠️ Projects</b><br>Projects that close your gaps, with a ready-made resume bullet<br><br><img src="docs/screenshots/tab-projects.webp" alt="Projects tab"></td>
    <td><b>🗺️ Career Roadmap</b><br>Skill gaps and a month-by-month learning plan<br><br><img src="docs/screenshots/tab-roadmap.webp" alt="Career Roadmap tab"></td>
  </tr>
  <tr>
    <td><b>📝 Interview Prep</b><br>Questions built from your own resume<br><br><img src="docs/screenshots/tab-interview.webp" alt="Interview Prep tab"></td>
    <td><b>🤖 Agents & RAG</b><br>The LangGraph pipeline trace and the knowledge it retrieved<br><br><img src="docs/screenshots/tab-agents.webp" alt="Agents and RAG tab"></td>
  </tr>
</table>

### Recruiter and Placement Cell portals

<table>
  <tr>
    <td width="50%"><b>💼 Recruiter</b><br>One job description, many resumes, one ranked shortlist<br><br><img src="docs/screenshots/recruiter-dashboard.webp" alt="Recruiter portal"></td>
    <td width="50%"><b>📊 Placement Cell</b><br>Auto-generated headlines and analytics across every resume<br><br><img src="docs/screenshots/placement-cell.webp" alt="Placement Cell analytics"></td>
  </tr>
</table>

---

## How it works

The backend runs a **LangGraph** workflow. Each box below is an agent with one job:

```text
Resume ─► Parser ─► ATS Scorer ─► Knowledge Retriever (RAG)
                                        │
        ┌───────────────┬───────────────┼────────────────┐
        ▼               ▼               ▼                ▼
    ATS Coach    Interview Coach  Career Strategist  Project Recommender
        └───────────────┴───────┬───────┴────────────────┘   (calls tools)
                                ▼
                        Quality Reviewer ──issues?──► Reviser ─┐
                                ▲                              │
                                └──────────────────────────────┘
                                │ passed
                                ▼
                  Synthesizer ─► Action Plan
                                ▼
                  Resume Builder ─► Your Ideal Resume
```

1. **Parse.** The resume becomes structured data: skills, education, experience and projects.
2. **Score.** A rules engine scores it on 7 dimensions. No AI is involved, so the score is reproducible.
3. **Retrieve.** RAG pulls advice from a curated knowledge base, using a different query for each agent based on what's wrong with *this* resume.
4. **Specialists run in parallel.** Four agents write the rewrites, interview questions, roadmap and projects at the same time.
5. **Review.** A rule-based critic rejects made-up quotes, advice to learn skills you already have, and projects that close no gap. Agents that fail are re-run once with the critique.
6. **Synthesize.** Everything is merged into one prioritized action plan, then your resume is rebuilt with the fixes applied.

### AI concepts used

| Concept | Where it shows up |
| --- | --- |
| **LLMs** | Gemini via LangChain for parsing, coaching, roadmap, projects and synthesis ([`llm.py`](backend/app/agents/llm.py)) |
| **Prompt engineering** | A role prompt per agent, labelled context sections, shared anti-hallucination guardrails, personas, and the critique added to the prompt on revision |
| **Structured output** | Every agent returns a Pydantic model ([`resume.py`](backend/app/models/resume.py)) |
| **RAG** | Curated career notes → chunks split by heading → local MiniLM embeddings → ChromaDB, with visible citations ([`rag/`](backend/app/rag/)) |
| **Agents** | Nine nodes, each with one responsibility ([`agents/`](backend/app/agents/)) |
| **Tool use (ReAct)** | The Project Recommender decides which of four tools to call before it answers ([`project_agent.py`](backend/app/agents/project_agent.py)) |
| **Workflows** | Sequential chain, parallel fan-out, join, conditional edge and a loop ([`coordinator.py`](backend/app/agents/coordinator.py)) |
| **Reflection** | A critic checks the outputs, and failing agents are re-run with its feedback ([`review_agent.py`](backend/app/agents/review_agent.py)) |
| **Evaluation** | Offline unit tests, including one that injects a made-up quote and checks it never reaches the final report ([`tests/`](backend/tests/)) |

📖 **[ARCHITECTURE.md](ARCHITECTURE.md)** covers each part in depth, with the design decisions and trade-offs.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Recharts, Framer Motion, GSAP |
| Backend | FastAPI (Python) |
| Agents | LangGraph, LangChain |
| LLM | Google Gemini 2.5 Flash (optional) |
| RAG | ChromaDB with local `all-MiniLM-L6-v2` embeddings |
| Database | MongoDB Atlas, or local JSON files |
| Hosting | Vercel (frontend) and Render (API) |

---

## Run it locally

**You need:** Node.js 20+ and Python 3.10+.

**1. Start the API**

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # optionally add GOOGLE_API_KEY
uvicorn app.main:app --reload --port 8000
```

**2. Start the website** (in a second terminal)

```powershell
cd frontend
npm install
npm run dev
```

**3. Open http://localhost:5173** and sign in with the demo **Candidate** account. Upload a resume, or use [`backend/sample_data/rahul_gupta_fresher.pdf`](backend/sample_data/rahul_gupta_fresher.pdf).

**4. Run the tests** (offline; about 1 second once the embedding model has loaded)

```powershell
cd backend
python -m unittest discover tests -v
```

### Settings

Set these in `backend/.env`. All of them are optional.

| Variable | Default | What it does |
| --- | --- | --- |
| `GOOGLE_API_KEY` | empty | Turns on Gemini. If empty, every agent uses its offline fallback |
| `LLM_MODEL` | `gemini-2.5-flash` | Which Gemini model to use |
| `MONGO_URI` | empty | Uses MongoDB. If empty, data is saved as JSON in `backend/data/` |
| `JWT_SECRET` | dev value | Set your own secret anywhere outside local development |

---

## Deployment

The live site uses **Vercel** for the frontend, **Render** for the API and **MongoDB Atlas** for data.

1. **MongoDB Atlas:** create a free M0 cluster and a database user, allow access from `0.0.0.0/0`, then copy the `mongodb+srv://` connection string.
2. **Render (API):** choose New → Blueprint and select this repo. [`render.yaml`](render.yaml) installs the slim [`requirements-render.txt`](backend/requirements-render.txt), which runs embeddings on ONNX Runtime instead of PyTorch so they fit in 512 MB. Set `GOOGLE_API_KEY`, `MONGO_URI` and `CORS_ORIGINS` (your Vercel URL), then check `https://<service>.onrender.com/api/health`.
3. **Vercel (frontend):** import the repo, set the **Root Directory** to `frontend`, and add `VITE_API_URL=https://<service>.onrender.com`.

On the free plan, Render's disk is temporary, so the knowledge base is re-indexed each time the API starts. Users, jobs and analyses are kept in Atlas.

---

## Project structure

```text
backend/
  app/
    agents/      LangGraph coordinator and the nine agents
    rag/         embeddings, ChromaDB store, retriever, knowledge/*.md
    services/    PDF/DOCX parsing, ATS scoring, skills list, ranking
    models/      Pydantic schemas for every agent's output
    routers/     FastAPI endpoints (auth, candidate, recruiter, analytics)
  tests/         offline workflow tests
  sample_data/   sample resumes and a job description
frontend/
  src/
    pages/       Landing, Auth, Candidate (report tabs), Recruiter, Placement Cell
    components/  UI kit, charts, persona characters, Bombay street scene
docs/
  screenshots/   images used in this README
```

---

## Limitations

- This is a career-coaching tool, not a hiring-decision system. ATS scores are indicators based on rules, not predictions of outcomes.
- AI suggestions can be wrong. Check every edit, skill, resource and salary figure, and never add skills or numbers that don't match your real experience.
- Scanned (image-only) PDFs aren't supported, because there's no OCR.
- When Gemini is enabled, resume text is sent to Google. Embeddings always run locally.
