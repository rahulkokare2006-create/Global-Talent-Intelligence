# Professional Module (`professional/`)

**Owner:** Developer 3  
**FastAPI Prefix:** `/api/v1/professional`  
**Status:** Architecture & documentation ready (implementation not started)

---

## Developer Responsibilities

Developer 3 owns candidate/professional identity profiles and credential portfolios:
- Core professional profile management (headline, bio, location, availability, links)
- Work experience, education, certifications, and self-reported vs. verified skills
- Portfolio items and resume/credential metadata tied to `user_id`
- Frontend profile & portfolio views under `frontend/` when UI development begins

---

## FastAPI & Shared SQLite Integration

- **Router Mounting:** Expose `router = APIRouter()` in `professional/router.py` and mount it in [`../backend/main.py`](../backend/main.py) at `/api/v1/professional`.
- **Database Access:** Import `Base` and `get_db` from `backend.database` so all profile and portfolio tables reside in the single shared SQLite database (`data/talent_intelligence.db`).
- **Common Identity:** All profile records use the shared `user_id` primary/foreign key specified in [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md).
- **Cross-Module Consumers:** `ranking/` and `recruitment/` read candidate profile summaries via agreed service methods or API contracts.

---

## Recommended Internal Layout (When Development Starts)

```text
professional/
├── __init__.py
├── router.py      # FastAPI APIRouter endpoints (/api/v1/professional/*)
├── models.py      # SQLAlchemy models inheriting from backend.database.Base
├── schemas.py     # Pydantic request/response schemas
├── service.py     # Profile & portfolio CRUD and lookup helpers
└── README.md
```
