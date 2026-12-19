# Global-Talent-Intelligence

A modular, full-stack talent intelligence platform designed for **four developers working in parallel** using **React + Vite + Tailwind CSS** on the frontend and **Python FastAPI + SQLite** on the backend.

> **Project Status:** Repository scaffolding & architecture setup complete. Individual application features are intentionally not implemented yet.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS |
| **Backend API** | Python FastAPI, Uvicorn, Pydantic |
| **Database** | Single shared SQLite database (`data/talent_intelligence.db`) via SQLAlchemy |
| **Collaboration** | Git + GitHub (feature-branch workflow) |

---

## Repository Structure

```text
Global-Talent-Intelligence/
├── frontend/               # React + Vite + Tailwind CSS client app
│   └── README.md
├── backend/                # Central FastAPI app & shared SQLite configuration
│   ├── main.py             # App entry point, CORS, health check, router mounting
│   ├── database.py         # Single shared SQLite engine, SessionLocal, Base, get_db
│   └── README.md
├── assessment/             # Dev 1: Skill assessments, tests, & verification
│   └── README.md
├── ranking/                # Dev 2: Talent scoring, ranking & benchmarking engine
│   └── README.md
├── professional/           # Dev 3: Professional profiles, credentials & portfolios
│   └── README.md
├── recruitment/            # Dev 4: Job postings, matching & hiring pipelines
│   └── README.md
├── data/                   # Shared SQLite database storage directory
│   └── README.md
├── docs/                   # Cross-team contracts & architecture docs
│   └── API_CONTRACTS.md    # Common user IDs, response envelopes & router specs
├── requirements.txt        # Shared Python backend dependencies
├── .gitignore
└── README.md
```

---

## Four-Developer Ownership & Responsibilities

Each developer owns one core domain module end-to-end (FastAPI router, SQLAlchemy models, Pydantic schemas, business logic, and corresponding frontend views/components) while respecting shared contracts in [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md).

| Developer | Owned Module | API Prefix | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Developer 1** | `assessment/` | `/api/v1/assessment` | Skill tests, question banks, submission grading, verification badges, assessment history |
| **Developer 2** | `ranking/` | `/api/v1/ranking` | Composite talent scoring algorithms, leaderboards, percentile calculations, skill benchmarks |
| **Developer 3** | `professional/` | `/api/v1/professional` | User profiles, resumes/portfolios, experience, verified skills, certifications |
| **Developer 4** | `recruitment/` | `/api/v1/recruitment` | Job descriptions, recruiter pipelines, candidate-role matching, shortlisting & status tracking |

### Shared Responsibilities
- **`backend/`**: Coordinated by all 4 developers (primarily touched only when registering a module router in `backend/main.py` or updating shared base models in `backend/database.py`).
- **`frontend/`**: Shared shell/routing setup, with each developer owning their module's pages and API client hooks under separate feature folders when frontend scaffolding begins.
- **`docs/API_CONTRACTS.md`**: Single source of truth for request/response formats and shared `user_id` conventions. Any breaking change requires a team review via Pull Request.

---

## How All Modules Connect Through FastAPI

1. **Single Entry Point (`backend/main.py`)**: All domain modules are mounted as independent `APIRouter` instances under `/api/v1/<module>` on one FastAPI server.
2. **Shared Database (`backend/database.py`)**: Every module imports `Base` and `get_db` from `backend.database`, reading and writing to the single shared SQLite database at `data/talent_intelligence.db`.
3. **Common Identity (`user_id`)**: All candidate and recruiter records link back to a common `user_id` format defined in [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md), enabling clean joins and cross-module lookups without duplicated user tables.
4. **Decoupled Module Boundaries**: Modules do not mutate another module's tables directly. Cross-module data is exchanged via module service functions or documented HTTP/API contracts.

---

## GitHub Parallel Workflow (4 Developers)

To prevent merge conflicts while working simultaneously:

1. **Protected `main` branch**: Never push directly to `main`. Merge only via Pull Requests (with at least 1 peer review).
2. **Module-scoped feature branches**:
   - `feat/assessment-<task>` (Developer 1)
   - `feat/ranking-<task>` (Developer 2)
   - `feat/professional-<task>` (Developer 3)
   - `feat/recruitment-<task>` (Developer 4)
3. **Pull before branching & before PR**: Always `git pull origin main` and rebase/merge into your feature branch before opening a PR.
4. **Never commit SQLite `.db` files**: `data/*.db` is ignored in `.gitignore`. Each developer generates/migrates their local database from code.
5. **Lock shared files**: Coordinate in chat before editing `backend/main.py`, `backend/database.py`, `requirements.txt`, or `docs/API_CONTRACTS.md`.
