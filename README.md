# Credentia — Global Talent Intelligence Platform

Credentia is a full-stack talent intelligence, skill verification, mentorship, and blind recruitment platform supporting three independent roles: **Student**, **Professional**, and **Company / Recruiter**.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Lucide Icons
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy, SQLite (dev) / PostgreSQL-ready
- **AI & Ranking Engine (`ranking/`):** Adaptive Rasch assessment, sandboxed coding challenges + V3 understanding check, AST project inspection, evidence-based points & blind candidate matching

## Local Setup & Startup

### 1. Backend
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```
Health check: `GET http://127.0.0.1:8000/health`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Production Build
```bash
cd frontend
npm run build
```

## Seeded Demo Accounts (Password: `demo-password`)
- **Student:** `candidate1@gti.local` (Aarav Sharma)
- **Professional:** `professional@gti.local` (Meera Deshmukh)
- **Company / Recruiter:** `recruiter@gti.local` (Elena Vance · NavaPay Technologies)

## Automated Tests
```bash
python -m ranking.selftest
```

## Production & Hosting Notes
1. Copy `.env.example` to `.env` and set a strong `CREDENTIA_JWT_SECRET`, `CREDENTIA_CORS_ORIGINS`, and `CREDENTIA_ALLOW_DEV_HEADER=false`.
2. Copy `frontend/.env.example` to `frontend/.env.production` and set `VITE_API_BASE_URL` to your deployed FastAPI origin.
3. **Database:** SQLite (`data/talent_intelligence.db`) is pre-configured for local development. For ephemeral cloud hosts (Render/Railway/Fly), attach a persistent volume or switch `DATABASE_URL` to PostgreSQL.
4. **File Uploads:** Uploaded resumes/certificates are stored in `CREDENTIA_UPLOAD_DIR` (`data/uploads/`). Mount a persistent disk or adapt `backend/uploads.py` to S3/GCS before scaling horizontally.
