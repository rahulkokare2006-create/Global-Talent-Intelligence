# Professional Module (`professional/`)

**Owner:** Developer 3  
**FastAPI Prefix:** `/api/v1/professional`  
**Status:** Implemented (Backend + Frontend + Tests)

---

## Implemented Features

- **Professional Profile Management:** Full create/view/edit/update, public profile view, weighted profile completion percentage with exact missing items.
- **Work Experience Management:** Full CRUD with employment types, current role handling, and skills used.
- **Education Management:** Full CRUD (institution, degree, field of study, start/graduation years, description; excludes marks/GPA).
- **Certifications & Skills:** Certification CRUD plus strict separation between self-reported skills (`source = "self_reported"`, `is_verified = False` enforced by SQLite `CHECK` constraints) and read-only assessment-verified skills from Developer 1.
- **Portfolio Management:** Full CRUD with technologies, live URL, GitHub URL, image URL, and completion date.
- **Resume Management:** External URL metadata (`storage_type = "external_url"`) **and** real validated file upload storage (`storage_type = "uploaded_file"`, `.pdf/.doc/.docx`, max 5 MB, magic-byte validation, safe download endpoint), plus default resume selection.
- **Verified Student Discovery:** Search/filter by name, skill, education, and verification status. Honestly reports when Developer 1's `assessment_*` tables are unavailable rather than fabricating verified records.
- **Student Referral System:** Submit referrals, track status (`Submitted` → `Reviewed` → `Verified Hire`) with audit history, authorized status updates. Referral points are intentionally disabled pending team PRD alignment.
- **Mentorship System:** Browse available mentors, request mentorship, accept/reject/cancel, schedule sessions, mark completed (0 points), and student confirmation (50 points inside an atomic SQLite `BEGIN IMMEDIATE` transaction, capped at 3 credited sessions per student per UTC month, duplicate-credit prevented by `UNIQUE(mentorship_id)`).
- **Professional Points & Leaderboard:** Immutable point ledger (`points = 50` DB check constraint) and SQL-aggregated global leaderboard with profile links.

---

## Authentication Note

Shared JWT authentication is not implemented yet (see [`../docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md)). Private and mutating endpoints verify the acting user via the `X-User-Id` header against the shared `users` table and enforce ownership and role authorization checks.

---

## Database Tables (`professional_*`)

- `professional_profiles`
- `professional_experiences`
- `professional_educations`
- `professional_certifications`
- `professional_skills`
- `professional_portfolio_projects`
- `professional_resumes`
- `professional_referrals`
- `professional_mentorships`
- `professional_point_transactions`

---

## Internal Layout

```text
professional/
├── __init__.py
├── models.py          # SQLAlchemy models inheriting from backend.database.Base
├── schemas.py         # Pydantic v2 request/response validation schemas
├── service.py         # Business logic, transactions, cross-module read-only checks
├── router.py          # FastAPI APIRouter mounted at /api/v1/professional
├── tests/
│   └── test_professional_api.py
└── README.md
```
