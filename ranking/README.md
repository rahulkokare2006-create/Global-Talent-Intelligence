# Ranking Module (`ranking/`)

**Owner:** Developer 2  
**FastAPI Prefix:** `/api/v1/ranking`  
**Status:** Architecture & documentation ready (implementation not started)

---

## Developer Responsibilities

Developer 2 owns all talent scoring, benchmarking, and ranking intelligence:
- Composite talent score calculation combining assessment results and profile signals
- Global, role-specific, and skill-specific candidate leaderboards
- Percentile calculation, tier classification, and ranking history/snapshots
- Frontend leaderboard and analytics views under `frontend/` when UI development begins

---

## FastAPI & Shared SQLite Integration

- **Router Mounting:** Expose `router = APIRouter()` in `ranking/router.py` and mount it in [`../backend/main.py`](../backend/main.py) at `/api/v1/ranking`.
- **Database Access:** Import `Base` and `get_db` from `backend.database` so ranking snapshots/metrics are stored in the single shared SQLite database (`data/talent_intelligence.db`).
- **Common Identity:** Index all rankings and scores by the shared `user_id` convention defined in [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md).
- **Cross-Module Inputs:** Reads verified scores from `assessment/` and profile credentials from `professional/` without mutating those modules' tables.

---

## Recommended Internal Layout (When Development Starts)

```text
ranking/
├── __init__.py
├── router.py      # FastAPI APIRouter endpoints (/api/v1/ranking/*)
├── models.py      # SQLAlchemy models inheriting from backend.database.Base
├── schemas.py     # Pydantic request/response schemas
├── service.py     # Scoring algorithms, percentiles & leaderboard queries
└── README.md
```
