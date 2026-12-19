# Assessment Module (`assessment/`)

**Owner:** Developer 1  
**FastAPI Prefix:** `/api/v1/assessment`  
**Status:** Architecture & documentation ready (implementation not started)

---

## Developer Responsibilities

Developer 1 owns all skill evaluation, testing, and verification workflows:
- Assessment catalog & question/challenge management
- Candidate test sessions, submissions, and automated/rubric grading
- Skill verification scores and verification badges linked to `user_id`
- Frontend assessment views under `frontend/` when UI development begins

---

## FastAPI & Shared SQLite Integration

- **Router Mounting:** Expose `router = APIRouter()` in `assessment/router.py` and mount it in [`../backend/main.py`](../backend/main.py) at `/api/v1/assessment`.
- **Database Access:** Import `Base` and `get_db` from `backend.database` so all assessment tables live in the single shared SQLite database (`data/talent_intelligence.db`).
- **Common Identity:** Reference candidates using the shared `user_id` format defined in [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md).
- **Downstream Consumers:** `ranking/` and `professional/` consume verified assessment scores via agreed service interfaces or API contracts.

---

## Recommended Internal Layout (When Development Starts)

```text
assessment/
├── __init__.py
├── router.py      # FastAPI APIRouter endpoints (/api/v1/assessment/*)
├── models.py      # SQLAlchemy models inheriting from backend.database.Base
├── schemas.py     # Pydantic request/response schemas
├── service.py     # Business logic & grading workflows
└── README.md
```
