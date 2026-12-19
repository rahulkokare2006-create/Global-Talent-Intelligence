# Frontend (`frontend/`)

Client-side web application for **Global-Talent-Intelligence**, built with **React + Vite + Tailwind CSS**.

> **Status:** React + Vite + Tailwind CSS starter shell initialized with module workspaces and shared API client.

---

## Technology Stack

- **Framework:** React + Vite
- **Styling:** Tailwind CSS (`@tailwindcss/vite`)
- **Backend API Proxy:** Vite proxies `/api/*` and `/health` to `http://127.0.0.1:8000`
- **Dev Server Origin:** `http://localhost:5173` (pre-configured in `backend/main.py` CORS settings)

---

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

---

## Parallel Development Structure (4 Developers)

Each developer works inside their own module folder under `frontend/src/modules/`:

```text
frontend/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── api/
    │   └── client.js                     # Shared fetch wrapper for { success, message, data, error }
    ├── components/
    │   └── ModuleStatusCard.jsx          # Shared starter card
    ├── modules/
    │   ├── assessment/AssessmentPage.jsx     # Developer 1 UI workspace
    │   ├── ranking/RankingPage.jsx           # Developer 2 UI workspace
    │   ├── professional/ProfessionalPage.jsx # Developer 3 UI workspace
    │   └── recruitment/RecruitmentPage.jsx   # Developer 4 UI workspace
    ├── App.jsx                           # Top-level module tabs + active user_id switcher
    ├── index.css
    └── main.jsx
```

---

## Integration Rules

1. **Follow `docs/API_CONTRACTS.md`**: All API calls must expect the unified response envelope (`{ success, message, data, error }`) and pass/store the common `user_id`.
2. **Coordinate shared UI shell edits**: Changes to global navigation, routing (`App.jsx`/`main.jsx`), or `package.json` should be merged via quick, reviewed PRs so teammates stay unblocked.
