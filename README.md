# Conclude One

**Enterprise Decision Intelligence Platform**

- **GitHub Repository:** https://github.com/PranayAkuthota/ConcludeOne

---

Conclude One is a multi-agent decision orchestration web app built with Express, MongoDB/Mongoose, LangGraph (`@langchain/langgraph`), React (Vite + Tailwind CSS), and optional ChromaDB retrieval-augmented generation (RAG). It accepts meeting transcripts, CRM notes, and email context for a case, executes a multi-step agent pipeline, and routes generated recommendations through a human-in-the-loop approval queue.

---

## Tech Stack

### Frontend (`client/`)
- React 19 + Vite 8 + React Router v7
- Tailwind CSS + Lucide icons + Recharts
- `oxlint` for linting

### Backend (`server/`)
- Node.js + Express 5 + Mongoose 9 (`User`, `Case`, `Memory` models)
- `@langchain/langgraph` workflow orchestration (`Planner -> [Meeting, CRM, Context] -> Gather -> Risk -> Recommendation -> Memory`)
- Multi-provider AI failover (`Gemini 2.5 Flash / Flash-Lite`, `OpenRouter`, `Groq`) via `ProviderFactory` / `FallbackProvider`
- Optional ChromaDB vector retrieval (`server/ai/vector/chromaClient.js`, degrading gracefully when ChromaDB is unavailable)
- JWT authentication (`bcryptjs` + `jsonwebtoken`) and `zod` input/schema validation

---

## Project Structure

```text
ConcludeOne/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # UI, layout, execution graph, case modals
│   │   ├── lib/                # API fetch wrapper (defaults to http://localhost:3005 in dev)
│   │   ├── pages/              # Dashboard, Cases, CaseDetail, Approvals, Settings, etc.
│   │   └── App.jsx
├── server/                     # Express + LangGraph backend
│   ├── ai/
│   │   ├── agents/             # Planner, Meeting, CRM, Context, Gather, Risk, Recommendation, Memory
│   │   ├── orchestrator/       # LangGraph StateGraph definition (langGraphWorkflow.js)
│   │   ├── providers/          # Gemini, OpenRouter, Groq + FallbackProvider
│   │   ├── tools/              # CRM, memory, transcript, business rules, vector search
│   │   └── vector/             # ChromaDB client & RAG query helper
│   ├── config/                 # MongoDB connector, JWT helper, domain templates
│   ├── middleware/             # JWT auth middleware (protect)
│   ├── models/                 # Mongoose schemas (User, Case, Memory)
│   ├── routes/                 # /api/auth and /api routes
│   ├── scripts/                # seedChroma.js, diverse case generator, matrix validator
│   └── index.js                # Express server entry point (default PORT=3005)
└── package.json                # Root monorepo convenience scripts
```

---

## Setup Instructions

### Prerequisites
- Node.js 22+
- MongoDB (`MONGO_URI`, e.g., local `mongodb://127.0.0.1:27017/conclude_one` or MongoDB Atlas)
- At least one AI provider API key (`GEMINI_API_KEY`, `OPENROUTER_API_KEY`, or `GROQ_API_KEY`)
- Optional: ChromaDB (`http://localhost:8000` or Chroma Cloud credentials) for playbook vector retrieval

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Set JWT_SECRET, MONGO_URI, and at least one AI provider key in server/.env
npm run dev
```

Required environment variables (see [server/.env.example](./server/.env.example)):
- `PORT=3005`
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Required outside `NODE_ENV=test` (no hardcoded fallback secret in development/production)
- `GEMINI_API_KEY` / `OPENROUTER_API_KEY` / `GROQ_API_KEY` — At least one provider key

Optional ChromaDB playbook seeding:
```bash
cd server
node scripts/seedChroma.js
```

### 2. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

In development, `client/src/lib/api.js` defaults `API_BASE_URL` to `http://localhost:3005` unless `VITE_API_URL` is set.

---

## Running Tests & Verification

### Backend Unit Tests (`server/`)
```bash
cd server
npm test
```
Uses Node's built-in test runner (`tests/*.test.js`) with mocked Mongoose models, LangGraph invocations, and AI provider stubs so tests run deterministically without requiring live MongoDB, ChromaDB, or paid LLM API keys.

### Frontend Lint & Build (`client/`)
```bash
cd client
npm run lint
npm run build
```

---

## Deployment

For Render deployment instructions, see [RENDER_DEPLOYMENT.md](./RENDER_DEPLOYMENT.md). Note that [client/vercel.json](./client/vercel.json) provides SPA route rewrites if the frontend is hosted on Vercel.

---

## Architecture Notes & Known Limitations

- **Live vs. Static / Baseline Endpoints:** Case creation (`POST /api/cases`), retries (`POST /api/cases/:id/retry`), approvals (`POST /api/approvals/:caseId/{approve,reject,modify}`), and case reads execute against MongoDB and the LangGraph pipeline. By contrast, `GET /api/agents` and `GET /api/knowledge` currently return static catalog snapshots, and `GET /api/analytics` returns baseline defaults (`94%`, `90%`) when a user has zero cases and reports `"4.2s"` average latency when cases exist.
- **Demo Mode:** `AI_PROVIDER=demo` is disabled in `ProviderFactory`; an active Gemini, OpenRouter, or Groq API key is required to run live workflows.
- **Domain Configuration Scope:** `GET/POST /api/settings/active-domain` validates `domainId` against `server/config/domainTemplates.json` and attempts to persist `server/config/activeDomain.json` (falling back to an in-memory override on read-only filesystems). Domain selection is currently instance-wide rather than per-user in MongoDB.
- **Test Scope:** CI runs mocked backend unit tests (`server/npm test`) and frontend lint/build (`client/npm run lint && npm run build`); end-to-end tests against live LLM providers, MongoDB, and ChromaDB are not executed in CI.
