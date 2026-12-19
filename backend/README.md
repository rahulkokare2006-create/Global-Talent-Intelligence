# Backend (`backend/`)

Central **FastAPI** application and **single shared SQLite database** layer for **Global-Talent-Intelligence**.

---

## Files

| File | Responsibility |
| :--- | :--- |
| `main.py` | FastAPI app initialization, CORS configuration for React + Vite, startup DB initialization, `/health` endpoint, and central `APIRouter` mounting point. |
| `database.py` | Single shared SQLite engine (`data/talent_intelligence.db`), foreign-key enforcement (`PRAGMA foreign_keys=ON`), `SessionLocal`, declarative `Base`, `get_db()` dependency, and `init_db()`. |

---

## How Modules Connect Through FastAPI

Every domain module (`assessment/`, `ranking/`, `professional/`, `recruitment/`) stays isolated in its own top-level folder and plugs into `backend/main.py` via FastAPI `APIRouter`:

1. **Expose a router** in each module (e.g., `assessment/router.py` exposing `router = APIRouter()`).
2. **Import shared DB utilities** inside each module:
   ```python
   from backend.database import Base, get_db
   ```
3. **Register the router** in `backend/main.py` under `/api/v1/<module>`:
   - `/api/v1/assessment`
   - `/api/v1/ranking`
   - `/api/v1/professional`
   - `/api/v1/recruitment`
4. **Cross-module communication**:
   - Modules share the same `user_id` convention defined in [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md).
   - Never modify another developer's tables directly; read shared data through agreed service functions or documented API endpoints.

---

## Running Locally (From Project Root)

Always run commands from `Global-Talent-Intelligence/` so `backend`, `assessment`, `ranking`, `professional`, and `recruitment` resolve cleanly as top-level packages:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Interactive OpenAPI docs will be available at `http://localhost:8000/docs`.
