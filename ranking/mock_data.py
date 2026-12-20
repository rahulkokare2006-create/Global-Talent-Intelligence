"""
Offline mock & seeded fictional cohort data for Credentia Ranking (PRD v2: P8).

Keeps the demo 100% functional without external AI APIs or internet access.
- Real DB seed records link strictly to the existing seeded ``users.user_id``
  values from ``backend/models.py`` so SQLite FK checks always pass.
- Fictional cohort peers are clearly tagged ``is_seeded_cohort=True`` and
  shown strictly as blind aliases ("within the cohort", rule P8).
"""

from __future__ import annotations

from typing import Any

# Seeded records for existing users in backend/models.py (strict FK compliance)
SEEDED_REAL_PROFILES: list[dict[str, Any]] = [
    {
        "user_id": "11111111-1111-4111-8111-111111111111",
        "alias": "orbit-1111",
        "board": "student",
        "goal_role": "Backend Engineer",
        "language": "en",
        "claimed_skills": ["docker", "kubernetes", "sql"],
        "skills": [
            {
                "skill_name": "python",
                "level": 3,
                "status": "Verified",
                "confidence": "good",
                "plausible_range": "[3, 3]",
                "why": "Adaptive Rasch 84% + 5/5 hidden tests passed on debug challenge.",
                "credential_jti": "cred-py-1111",
                "variant_id": "py-4-v2",
            },
            {
                "skill_name": "sql",
                "level": 2,
                "status": "Provisional",
                "confidence": "provisional",
                "plausible_range": "[1, 3]",
                "why": "Adaptive Rasch 62%; practical edge-case check pending review.",
                "credential_jti": "cred-sql-1111",
                "variant_id": "sql-3-v1",
            },
            {
                "skill_name": "git",
                "level": 2,
                "status": "Verified",
                "confidence": "good",
                "plausible_range": "[2, 2]",
                "why": "Verified branch/PR workflow practical check.",
                "credential_jti": "cred-git-1111",
                "variant_id": "git-1-v1",
            },
        ],
        "events": [
            {
                "event_type": "project",
                "skill_name": "python",
                "title": "CLI Expense Tracker API",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "proj-1111-a",
                "event_date": "2026-12-15",
            },
            {
                "event_type": "certificate",
                "skill_name": "sql",
                "title": "Relational Modeling Fundamentals",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "cert-1111-sql",
                "event_date": "2026-12-16",
            },
            {
                "event_type": "growth_bonus",
                "skill_name": "python",
                "title": "Level 2 -> 3 on new variant",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "grow-1111-1",
                "event_date": "2026-12-18",
            },
            {
                "event_type": "upload",
                "skill_name": "kubernetes",
                "title": "Self-uploaded Kubernetes PDF (unverified)",
                "status": "Needs live verification",
                "confidence": "low",
                "source_ref": "upl-1111-k8s",
                "event_date": "2026-12-18",
            },
        ],
    },
    {
        "user_id": "22222222-2222-4222-8222-222222222222",
        "alias": "prism-2222",
        "board": "student",
        "goal_role": "Full-Stack Engineer",
        "language": "hi",
        "claimed_skills": ["graphql", "redis"],
        "skills": [
            {
                "skill_name": "javascript",
                "level": 3,
                "status": "Verified",
                "confidence": "good",
                "plausible_range": "[3, 3]",
                "why": "Adaptive Rasch 81% + async debugging challenge passed.",
                "credential_jti": "cred-js-2222",
                "variant_id": "js-5-v1",
            },
            {
                "skill_name": "python",
                "level": 2,
                "status": "Verified",
                "confidence": "good",
                "plausible_range": "[2, 2]",
                "why": "Working application verified on standard tasks.",
                "credential_jti": "cred-py-2222",
                "variant_id": "py-3-v3",
            },
            {
                "skill_name": "algorithms",
                "level": 1,
                "status": "Provisional",
                "confidence": "provisional",
                "plausible_range": "[0, 2]",
                "why": "Early adaptive estimate; 3 more items suggested.",
                "credential_jti": None,
                "variant_id": "alg-2-v1",
            },
        ],
        "events": [
            {
                "event_type": "project",
                "skill_name": "javascript",
                "title": "Offline Study Planner UI",
                "status": "Verified",
                "confidence": "provisional",
                "source_ref": "proj-2222-a",
                "event_date": "2026-12-17",
            },
            {
                "event_type": "course_check",
                "skill_name": "javascript",
                "title": "Async JS Knowledge Check",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "course-2222-js",
                "event_date": "2026-12-18",
            },
            {
                "event_type": "referral",
                "skill_name": None,
                "title": "Peer endorsement referral (0 pts by rule P4)",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "ref-2222-1",
                "event_date": "2026-12-19",
            },
        ],
    },
    {
        "user_id": "33333333-3333-4333-8333-333333333333",
        "alias": "beacon-3333",
        "board": "professional",
        "goal_role": "Backend Engineer",
        "language": "en",
        "claimed_skills": ["terraform"],
        "skills": [
            {
                "skill_name": "python",
                "level": 4,
                "status": "Verified",
                "confidence": "good",
                "plausible_range": "[4, 4]",
                "why": "Verified Level 4 backed by executed code and production review.",
                "credential_jti": "cred-py-3333",
                "variant_id": "py-8-v2",
            },
        ],
        "events": [
            {
                "event_type": "experience_note",
                "skill_name": "python",
                "title": "Company-verified Senior Backend note",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "exp-3333-1",
                "event_date": "2026-12-01",
            },
            {
                "event_type": "referral_hired",
                "skill_name": None,
                "title": "Referral led to verified hire",
                "status": "Verified",
                "confidence": "good",
                "source_ref": "rh-3333-1",
                "event_date": "2026-12-10",
            },
            {
                "event_type": "mentoring_session",
                "skill_name": "python",
                "title": "Student-confirmed mentoring #1",
                "status": "Verified",
                "confidence": "good",
                "target_user_id": "11111111-1111-4111-8111-111111111111",
                "source_ref": "ment-3333-1",
                "event_date": "2026-12-12",
            },
            {
                "event_type": "mentoring_session",
                "skill_name": "python",
                "title": "Student-confirmed mentoring #2",
                "status": "Verified",
                "confidence": "good",
                "target_user_id": "11111111-1111-4111-8111-111111111111",
                "source_ref": "ment-3333-2",
                "event_date": "2026-12-18",
            },
        ],
    },
]

# Read-only fictional cohort peers (clearly flagged is_seeded_cohort=True)
FICTIONAL_COHORT_PEERS: list[dict[str, Any]] = [
    {
        "user_id": "cohort-stu-01",
        "alias": "kestrel-19",
        "board": "student",
        "goal_role": "Backend Engineer",
        "language": "kn",
        "is_seeded_cohort": True,
        "claimed_skills": ["aws"],
        "skills": [
            {"skill_name": "python", "level": 4, "status": "Verified", "confidence": "good"},
            {"skill_name": "sql", "level": 3, "status": "Verified", "confidence": "good"},
        ],
        "events": [
            {"event_type": "project", "status": "Verified", "confidence": "good", "event_date": "2026-12-12", "source_ref": "cs1-p1"},
            {"event_type": "growth_bonus", "status": "Verified", "confidence": "good", "event_date": "2026-12-14", "source_ref": "cs1-g1"},
        ],
    },
    {
        "user_id": "cohort-stu-02",
        "alias": "lotus-42",
        "board": "student",
        "goal_role": "Data Engineer",
        "language": "en",
        "is_seeded_cohort": True,
        "claimed_skills": ["spark"],
        "skills": [
            {"skill_name": "sql", "level": 3, "status": "Verified", "confidence": "good"},
            {"skill_name": "python", "level": 2, "status": "Verified", "confidence": "good"},
            {"skill_name": "data_structures", "level": 2, "status": "Provisional", "confidence": "provisional"},
        ],
        "events": [
            {"event_type": "certificate", "status": "Verified", "confidence": "good", "event_date": "2026-12-11", "source_ref": "cs2-c1"},
        ],
    },
    {
        "user_id": "cohort-stu-03",
        "alias": "river-07",
        "board": "student",
        "goal_role": "Full-Stack Engineer",
        "language": "hi",
        "is_seeded_cohort": True,
        "claimed_skills": ["nextjs"],
        "skills": [
            {"skill_name": "javascript", "level": 2, "status": "Verified", "confidence": "good"},
            {"skill_name": "sql", "level": 1, "status": "Verified", "confidence": "good"},
        ],
        "events": [
            {"event_type": "course_check", "status": "Verified", "confidence": "good", "event_date": "2026-12-10", "source_ref": "cs3-cc1"},
        ],
    },
    {
        "user_id": "cohort-pro-01",
        "alias": "cedar-88",
        "board": "professional",
        "goal_role": "Data Engineer",
        "language": "hi",
        "is_seeded_cohort": True,
        "claimed_skills": [],
        "skills": [
            {"skill_name": "sql", "level": 4, "status": "Verified", "confidence": "good"},
            {"skill_name": "python", "level": 3, "status": "Verified", "confidence": "good"},
        ],
        "events": [
            {"event_type": "experience_note", "status": "Verified", "confidence": "good", "event_date": "2026-12-03", "source_ref": "cp1-e1"},
            {"event_type": "mentoring_session", "status": "Verified", "confidence": "good", "target_user_id": "cohort-stu-02", "event_date": "2026-12-09", "source_ref": "cp1-m1"},
        ],
    },
    {
        "user_id": "cohort-pro-02",
        "alias": "solaris-54",
        "board": "professional",
        "goal_role": "Full-Stack Engineer",
        "language": "kn",
        "is_seeded_cohort": True,
        "claimed_skills": [],
        "skills": [
            {"skill_name": "javascript", "level": 4, "status": "Verified", "confidence": "good"},
        ],
        "events": [
            {"event_type": "experience_note", "status": "Verified", "confidence": "good", "event_date": "2026-12-02", "source_ref": "cp2-e1"},
            {"event_type": "mentoring_session", "status": "Verified", "confidence": "good", "target_user_id": "cohort-stu-03", "event_date": "2026-12-07", "source_ref": "cp2-m1"},
            {"event_type": "mentoring_session", "status": "Verified", "confidence": "good", "target_user_id": "cohort-stu-03", "event_date": "2026-12-14", "source_ref": "cp2-m2"},
        ],
    },
]

# Sample kit jobs for blind matching & verified resume assembly
SAMPLE_JOBS: list[dict[str, Any]] = [
    {
        "job_id": "job-backend-01",
        "title": "Junior Backend Engineer",
        "company_alias": "Northstar Cloud (Demo)",
        "required_skills": [
            {"skill_name": "python", "min_level": 3, "weight": 2.0},
            {"skill_name": "sql", "min_level": 2, "weight": 1.5},
            {"skill_name": "git", "min_level": 1, "weight": 0.8},
        ],
    },
    {
        "job_id": "job-fullstack-01",
        "title": "Full-Stack Developer",
        "company_alias": "CivicGrid Labs (Demo)",
        "required_skills": [
            {"skill_name": "javascript", "min_level": 3, "weight": 2.0},
            {"skill_name": "python", "min_level": 2, "weight": 1.2},
            {"skill_name": "sql", "min_level": 2, "weight": 1.0},
        ],
    },
    {
        "job_id": "job-data-01",
        "title": "Data Engineering Intern",
        "company_alias": "PulseMetrics (Demo)",
        "required_skills": [
            {"skill_name": "sql", "min_level": 3, "weight": 2.0},
            {"skill_name": "python", "min_level": 2, "weight": 1.5},
            {"skill_name": "data_structures", "min_level": 2, "weight": 1.0},
            {"skill_name": "algorithms", "min_level": 2, "weight": 1.0},
        ],
    },
]
