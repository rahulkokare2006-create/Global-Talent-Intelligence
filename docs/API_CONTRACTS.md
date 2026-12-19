# API Contracts & Shared Conventions

This document is the **single source of truth** for all four developers working on **Global-Talent-Intelligence**. Any breaking change to these conventions must be reviewed by all module owners via a GitHub Pull Request.

---

## 1. Common User Identity (`user_id`) Convention

All four modules (`assessment`, `ranking`, `professional`, `recruitment`) must use the exact same `user_id` standard so data links cleanly across the single shared SQLite database (`data/talent_intelligence.db`).

### Format & Type
- **Field Name:** `user_id` (always `user_id`, never `uid`, `candidateId`, or `account_id` in shared payloads)
- **Database Column Type:** `String(36)` / `VARCHAR(36)` (UTF-8)
- **Format:** UUID v4 string (lowercase hyphenated, 36 characters) — e.g.:
  ```text
  550e8400-e29b-41d4-a716-446655440000
  ```
- **Role Values (Shared User Enum):**
  - `candidate` — Professional taking assessments and appearing in rankings/recruitment
  - `recruiter` — Employer/hiring user creating jobs and managing pipelines
  - `admin` — Platform administrator

### Cross-Module Linkage Rules
1. Every candidate-owned record in `assessment`, `ranking`, `professional`, and `recruitment` must store `user_id` as a foreign key referencing the core `users.user_id` column.
2. Recruiter-owned records (such as job postings or pipeline actions in `recruitment`) must use `recruiter_id` (`String(36)` referencing `users.user_id`), while still using `user_id` for the candidate being evaluated or matched.
3. Never auto-increment integer IDs as public user identifiers across modules. Always pass the UUID `user_id` in API paths, query parameters, and JSON payloads.

### Reserved Seed / Test User IDs (For Parallel Local Testing)
Until shared authentication is implemented, all four developers can test against consistent deterministic UUIDs:

| Role | `user_id` | Intended Use |
| :--- | :--- | :--- |
| `candidate` | `11111111-1111-4111-8111-111111111111` | Primary test candidate |
| `candidate` | `22222222-2222-4222-8222-222222222222` | Secondary test candidate (ranking comparisons) |
| `recruiter` | `33333333-3333-4333-8333-333333333333` | Primary test recruiter |
| `admin` | `44444444-4444-4444-8444-444444444444` | Platform admin |

---

## 2. FastAPI Module Routing & Connection Architecture

All modules run inside **one FastAPI process** (`backend/main.py`) and connect to **one SQLite database** (`backend/database.py`).

| Module | Owner | Router Prefix | Tag |
| :--- | :--- | :--- | :--- |
| System Health | Shared | `/health` | `System` |
| `assessment/` | Developer 1 | `/api/v1/assessment` | `Assessment` |
| `ranking/` | Developer 2 | `/api/v1/ranking` | `Ranking` |
| `professional/` | Developer 3 | `/api/v1/professional` | `Professional` |
| `recruitment/` | Developer 4 | `/api/v1/recruitment` | `Recruitment` |

### SQLite Table Naming Convention
To prevent schema collisions in `data/talent_intelligence.db`:
- Shared core tables: `users`
- Developer 1 (`assessment/`): `assessment_*` (e.g., `assessment_tests`, `assessment_submissions`)
- Developer 2 (`ranking/`): `ranking_*` (e.g., `ranking_scores`, `ranking_snapshots`)
- Developer 3 (`professional/`): `professional_*` (e.g., `professional_profiles`, `professional_skills`)
- Developer 4 (`recruitment/`): `recruitment_*` (e.g., `recruitment_jobs`, `recruitment_applications`)

---

## 3. Standard API Response Conventions

Every FastAPI endpoint across all modules must return a **consistent JSON envelope** so the React + Vite frontend can handle responses, loading states, and errors uniformly.

### A. Success Response (Single Object or Action)
```json
{
  "success": true,
  "message": "Profile retrieved successfully.",
  "data": {
    "user_id": "11111111-1111-4111-8111-111111111111"
  },
  "error": null
}
```

### B. Paginated List Response
```json
{
  "success": true,
  "message": "Rankings retrieved successfully.",
  "data": {
    "items": [],
    "meta": {
      "page": 1,
      "page_size": 20,
      "total_items": 0,
      "total_pages": 0
    }
  },
  "error": null
}
```

### C. Error Response
```json
{
  "success": false,
  "message": "Candidate record not found.",
  "data": null,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "details": "No record exists for user_id 11111111-1111-4111-8111-111111111111."
  }
}
```

---

## 4. HTTP Status Codes & Error Codes

| HTTP Status | Meaning | Standard `error.code` |
| :--- | :--- | :--- |
| `200 OK` | Request succeeded | `null` |
| `201 Created` | Resource created | `null` |
| `400 Bad Request` | Invalid business input | `BAD_REQUEST` |
| `401 Unauthorized` | Missing or invalid credentials | `UNAUTHORIZED` |
| `403 Forbidden` | Insufficient role permissions | `FORBIDDEN` |
| `404 Not Found` | Entity or `user_id` not found | `RESOURCE_NOT_FOUND` |
| `409 Conflict` | Duplicate record or state conflict | `CONFLICT` |
| `422 Unprocessable Entity` | Pydantic schema validation failure | `VALIDATION_ERROR` |
| `500 Internal Server Error` | Unexpected server failure | `INTERNAL_ERROR` |

---

## 5. General Formatting Conventions

- **JSON Keys:** `snake_case` across all FastAPI request/response payloads.
- **Timestamps:** ISO 8601 UTC strings with `Z` suffix (e.g., `2026-12-20T08:30:00Z`).
- **Scores & Percentages:** Numeric floats rounded to 2 decimal places (`0.00` to `100.00`).
- **URL Paths:** Plural lowercase nouns with hyphens if needed (e.g., `/api/v1/assessment/skill-tests`).
