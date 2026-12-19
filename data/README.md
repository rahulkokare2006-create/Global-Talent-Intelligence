# Data Storage (`data/`)

This directory holds the **single shared SQLite database** for **Global-Talent-Intelligence**.

---

## Single Shared SQLite Architecture

- **Database File Path:** `data/talent_intelligence.db`
- **Configured In:** [`../backend/database.py`](../backend/database.py)
- **Foreign Keys:** Enforced on every connection (`PRAGMA foreign_keys=ON;`)
- **Rule for All 4 Modules:** Never create module-specific `.db` files (e.g., `assessment.db` or `ranking.db`). All tables for `assessment`, `ranking`, `professional`, and `recruitment` live together in `talent_intelligence.db` so records share a single source of truth via `user_id`.

---

## Git & Collaboration Rules

- **Never commit `.db` files:** `data/*.db`, `*.sqlite`, and journal/WAL files are ignored in `.gitignore`.
- **Auto-creation:** Running the FastAPI backend (`uvicorn backend.main:app --reload`) executes `init_db()` in `backend/database.py` and creates `data/talent_intelligence.db` automatically.
- **Table Naming:** Prefix module tables by domain (e.g., `assessment_*`, `ranking_*`, `professional_*`, `recruitment_*`) to avoid naming collisions across the four developers.
