# Frontend (`frontend/`)

Client-side web application for **Global-Talent-Intelligence**, built with **React + Vite + Tailwind CSS**.

> **Status:** Architecture placeholder only. Do not initialize Vite or install npm packages until frontend scaffolding begins.

---

## Planned Technology Stack

- **Framework:** React (with Vite bundler)
- **Styling:** Tailwind CSS
- **Backend API Base URL:** `http://localhost:8000/api/v1` (FastAPI)
- **Dev Server Origin:** `http://localhost:5173` (pre-configured in `backend/main.py` CORS settings)

---

## Parallel Development Structure (4 Developers)

When the Vite app is initialized inside `frontend/`, organize pages and API clients by domain module so all four developers can build UI features without merge conflicts:

```text
frontend/
├── src/
│   ├── api/            # Shared Axios/fetch client reading standard API response envelopes
│   ├── components/     # Shared UI primitives (Navbar, Layout, Badges, Tables)
│   └── modules/
│       ├── assessment/   # Developer 1 UI views & API hooks
│       ├── ranking/      # Developer 2 UI views & API hooks
│       ├── professional/ # Developer 3 UI views & API hooks
│       └── recruitment/  # Developer 4 UI views & API hooks
```

---

## Integration Rules

1. **Follow `docs/API_CONTRACTS.md`**: All API calls must expect the unified response envelope (`{ success, message, data, error }`) and pass/store the common `user_id`.
2. **Coordinate shared UI shell edits**: Changes to global navigation, routing (`App.jsx`/`main.jsx`), or `package.json` should be merged via quick, reviewed PRs so teammates stay unblocked.
