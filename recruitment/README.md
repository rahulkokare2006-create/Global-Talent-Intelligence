# Recruitment Module (`recruitment/`)

**Owner:** Developer 4  
**FastAPI Prefix:** `/api/v1/recruitment`  
**Status:** Architecture & documentation ready (implementation not started)

---

## Developer Responsibilities

Developer 4 owns employer/recruiter workflows and candidate-role matching:
- Job postings, role requirements, and required skill benchmarks
- Candidate-to-job matching and shortlist generation
- Hiring pipeline stages (shortlisted, interviewed, offered, hired, rejected)
- Frontend recruiter dashboard & pipeline views under `frontend/` when UI development begins

---

## FastAPI & Shared SQLite Integration

- **Router Mounting:** Expose `router = APIRouter()` in `recruitment/router.py` and mount it in [`../backend/main.py`](../backend/main.py) at `/api/v1/recruitment`.
- **Database Access:** Import `Base` and `get_db` from `backend.database` so job postings, applications, and pipeline records live in the single shared SQLite database (`data/talent_intelligence.db`).
- **Common Identity:** Reference both candidates and recruiters with the shared `user_id` format defined in [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md).
- **Cross-Module Inputs:** Uses candidate rankings from `ranking/` and profile summaries from `professional/` to power job matching.

---

## Recommended Internal Layout (When Development Starts)

```text
recruitment/
├── __init__.py
├── router.py      # FastAPI APIRouter endpoints (/api/v1/recruitment/*)
├── models.py      # SQLAlchemy models inheriting from backend.database.Base
├── schemas.py     # Pydantic request/response schemas
├── service.py     # Job matching & hiring pipeline logic
└── README.md
```
