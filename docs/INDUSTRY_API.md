# Industry Frontend Integration & Seed Data Guide

**Owner:** Roshani — `static/industry/*`, `static/style.css`, `static/index.html`, `docs/`, `data/seed_data.json`  
**Source of Truth:** Team Aura PRD v2 (CodeBharat 2026, Team ID `CB26-020`, Track PS-3 *The Unproven Talent*)

---

## 1. Blind Candidate Ranking Formula (PRD I2)
Implemented in `static/industry/industry.js` (`scoreCandidateForJob`):

- **Never reads** `private_profile` (college, marks, name, gender, country, language).
- For each required skill `r` in a job:
  - `ratio = min(proven_level / r.min_level, 1.0)`
  - `conf_mult = { good: 1.0, provisional: 0.6, low: 0.3 }`
  - `contribution = ratio * conf_mult * r.weight`
- `match_pct = (sum(contribution) / sum(r.weight)) * 100`
- **Tie-breaker (PRD P7):** Higher overall confidence (`good > provisional > low`).
- **Scope label:** Always displayed as **"within the seeded cohort"**.

## 2. Backend API Mapping (Section 9 of PRD v2)
| Feature | UI File | PRD Endpoint | Offline Demo Fallback |
| :--- | :--- | :--- | :--- |
| Register / Login | `static/index.html`, `static/app.js` | `POST /api/register`, `POST /api/login` | Local demo session in `localStorage` |
| Company profile (U3) | `static/industry/index.html` | `GET/PUT /api/profile` | Saved in `localStorage` |
| Create & list jobs (I1) | `static/industry/index.html` | `GET/POST /api/jobs` | Loaded from `data/seed_data.json` |
| Ranked blind candidates (I2, I3) | `static/industry/index.html` | `GET /api/jobs/{id}/candidates` | Computed client-side from `seed_data.json` |
| Send invite (I4) | `static/industry/index.html` | `POST /api/invite` | Stored in `localStorage` |
| Decision & feedback (I5, A3) | `static/industry/index.html` | `POST /api/feedback` | Mapped via `feedback_reason_codes` |
| Company feed post (I6) | `static/industry/index.html` | `POST /api/posts` | Stored in `localStorage` |

## 3. Seed Data Schema (`data/seed_data.json`)
- `meta`: Project identifiers, `"within the seeded cohort"` scope note, fictional data disclaimer.
- `companies`: Demo employer profiles (`cmp-meridian`, `cmp-clearmetric`).
- `kit_roles`: Pre-configured skill templates for quick job creation (I1).
- `jobs`: Open roles with `required_skills: [{ skill, min_level, weight }]`.
- `feedback_reason_codes`: Structured codes (e.g. `SQL_BELOW_LEVEL`) mapped to `skill_gap` + `roadmap_hint`.
- `candidates`: 4 fictional students with aliases, verified skills (`level`, `range`, `confidence`, `status`, `why`), `evidence`, `claimed_not_demonstrated`, `integrity_notes`, and segregated `private_profile` (never scored).
- `referrals`: Signed endorsement token (`scoring_impact: "0 points / 0 level change"`).
- `invites`, `feedback`, `posts`, `cert_registry`: Sample records so every dashboard tab renders meaningfully on first load.

## 4. Non-Functional Compliance
- Zero external CDNs, fonts, or JS frameworks.
- Fully responsive from **360 px** phones to desktop.
- Total static assets well under the ~100 KB per-page budget.
