# Credentia — Ranking & AI Engines Module (`ranking/`)

**Owner:** Developer 2  
**FastAPI Prefix:** `/api/v1/ranking`  
**Status:** Implemented (17/17 selftest probes passing, zero external AI APIs needed)

---

## Pure-Python AI Engines (Zero External Dependencies)

| File | PRD v2 Rules | Key Exported Functions |
| :--- | :--- | :--- |
| `ranking/scoring.py` | S1, S2, V8, V10 | `score_skill_evidence()`, `score_open_explanation()`, `assess_integrity()` |
| `ranking/adaptive.py` | V1 | `start_session()`, `submit_answer()`, `summarize_session()` |
| `ranking/challenges.py` | V2, V3 | `list_challenges()`, `evaluate_challenge_submission()`, `evaluate_understanding_check()`, `validate_code_safety()` |
| `ranking/project_check.py` | V4, V5 | `inspect_project_code()`, `verify_project_submission()`, `analyze_git_log()` |
| `ranking/points.py` | P1–P8 | `calculate_user_points()`, `compute_skill_points()`, `rank_leaderboard()`, `strip_protected_fields()` |
| `ranking/matching.py` | G1, I2, I3 | `match_candidate_to_job()`, `rank_candidates_for_job()` |
| `ranking/resume.py` | A2 | `assemble_verified_resume()` |
| `ranking/feedback.py` | A3, A4, G2–G4 | `map_rejection_codes_to_gaps()`, `generate_learning_roadmap()` |
| `ranking/selftest.py` | Sec 7 & 10 | `run_all_probes()` — run via `python -m ranking.selftest` |

### Exact PRD v2 Rules Enforced
- **Protected attributes never score** (`college`, `marks`, `name`, `gender`, `country`, `language`).
- **Blind outputs** expose `alias` only.
- **P1 Skill points:** `{0:0, 1:100, 2:250, 3:450, 4:700} × {good:1.0, provisional:0.6, low:0.3}`, capped at `700`/skill.
- **P2 Evidence bonuses:** project `+150 × conf`, certificate `+50`, course check `+50`.
- **P3 Growth bonus:** `+50` per verified level gain on a new variant, **max 1 per UTC day**.
- **P4 Zero points:** `upload`, `referral`, `post`, `unverified_claim`, `git_log` always earn `0`.
- **P5 Professional points (proposed):** experience note `+200`, referral → verified hire `+300`, student-confirmed mentoring `+50` (**max 3 per student per month**).
- **P6–P8:** separate `student` & `professional` leaderboards, `language` filters only (never scores), ties break on confidence, ranks labelled `"within the cohort"`.

---

## FastAPI Endpoints (`/api/v1/ranking/*`)

All responses use the shared `{ success, message, data, error }` envelope from `backend/schemas.py`.

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/status` | Module health & engine list |
| `GET` | `/leaderboard` | Blind `student` / `professional` leaderboards (`board`, `goal_role`, `skill`, `language`, `page`, `page_size`) |
| `GET` | `/points/{user_id}` | Full `"why these points"` ledger, skill caps & cohort rank |
| `GET` | `/summary/{user_id}` | Lightweight blind summary for Dev 3 & Dev 4 |
| `POST` | `/events` | Record an event & recalculate with P1–P5 anti-gaming caps |
| `GET` | `/jobs` | Demo kit roles for blind matching & resume previews |
| `POST` | `/match` | Blind candidate-to-job matching (`claimed_but_not_demonstrated` separated) |
| `POST` | `/resume` | Template-based verified-only resume JSON |
| `POST` | `/feedback-roadmap` | Rejection codes → skill gaps → week-by-week & multi-year roadmap |
| `POST` | `/project-check` | AST code inspection & fresh-input prediction check |
| `POST` | `/git-log` | Informational `git log` stats (0 pts, never decisive) |
| `GET` | `/challenges` | Public coding challenge specs (hidden tests never exposed) |
| `POST` | `/challenges/evaluate` | Restricted subprocess runner (5 hidden tests) + V3 understanding check |
| `POST` | `/adaptive/start` | Start Rasch 1PL adaptive session (3–8 items) |
| `POST` | `/adaptive/answer` | Score adaptive answer & return updated theta/SE/next item |
| `GET` | `/fairness-probe` | Run all 17 automated fairness & rule probes live |

---

## Running Locally

```bash
# 1. Run standalone selftest (no server needed)
python -m ranking.selftest

# 2. Run unified backend (from repo root)
uvicorn backend.main:app --reload --port 8000
```

Interactive docs: `http://localhost:8000/docs` (under the **Ranking** tag).

## Integration Notes for Teammates
- **Dev 1 (`assessment/`):** Import `from ranking.adaptive import ...`, `from ranking.challenges import ...`, `from ranking.scoring import ...`, and `from ranking.project_check import ...` (or call `/api/v1/ranking/events` when new verified evidence is finalized).
- **Dev 3 (`professional/`):** Import `from ranking.resume import assemble_verified_resume` and `from ranking.feedback import generate_learning_roadmap`, or call `GET /api/v1/ranking/summary/{user_id}`.
- **Dev 4 (`recruitment/`):** Import `from ranking.matching import rank_candidates_for_job` or call `POST /api/v1/ranking/match` and `GET /api/v1/ranking/summary/{user_id}`.
