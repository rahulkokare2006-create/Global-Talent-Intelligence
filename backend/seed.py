"""
Comprehensive startup seed data for all 3 Credentia roles:
  1. Student (`candidate1@gti.local` / 11111111-1111-4111-8111-111111111111)
  2. Professional (`professional@gti.local` / 55555555-5555-4555-8555-555555555555)
  3. Company (`recruiter@gti.local` / 33333333-3333-4333-8333-333333333333)

Idempotent: only inserts rows when absent so real user edits persist across restarts.
"""

import json
from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from backend.models import (
    Notification,
    PostComment,
    PostLike,
    SocialPost,
    StudentEvidenceItem,
    StudentProfile,
    UserConnection,
)
from professional.models import (
    ProfessionalCertification,
    ProfessionalEducation,
    ProfessionalExperience,
    ProfessionalMentorship,
    ProfessionalPortfolioProject,
    ProfessionalProfile,
    ProfessionalReferral,
    ProfessionalSkill,
)
from ranking.models import RankingMemberProfile, RankingPointEvent, RankingSkillLevel
from ranking.service import ensure_ranking_seeded
from recruitment.models import CompanyProfile, JobApplication, JobOpening

STUDENT_1_ID = "11111111-1111-4111-8111-111111111111"
STUDENT_2_ID = "22222222-2222-4222-8222-222222222222"
PRO_ID = "55555555-5555-4555-8555-555555555555"
RECRUITER_ID = "33333333-3333-4333-8333-333333333333"


def seed_all_demo_data(db: Session) -> None:
    """Seed working profile, evidence, company jobs, mentorship, social, and notification records."""
    ensure_ranking_seeded(db)
    _seed_student_data(db)
    _seed_professional_data(db)
    _seed_company_and_jobs(db)
    _seed_social_and_notifications(db)
    db.commit()


def _seed_student_data(db: Session) -> None:
    if not db.query(StudentProfile).filter(StudentProfile.user_id == STUDENT_1_ID).first():
        db.add(
            StudentProfile(
                user_id=STUDENT_1_ID,
                headline="Final-Year B.Tech CS Student · Python, FastAPI & Distributed Systems",
                about=(
                    "Building fault-tolerant backend APIs, SQL analytics pipelines, and verifiable "
                    "open-source developer tooling. Seeking Backend / Full-Stack SWE roles."
                ),
                location="Pune, India",
                college="COEP Technological University",
                degree="B.Tech Computer Science & Engineering",
                graduation_year="2026",
                education_json=json.dumps(
                    [
                        {
                            "id": "edu-1",
                            "institution": "COEP Technological University",
                            "degree": "B.Tech in Computer Science",
                            "period": "2022 – 2026",
                            "grade": "9.1 CGPA",
                        }
                    ]
                ),
                experience_json=json.dumps(
                    [
                        {
                            "id": "exp-1",
                            "role": "Backend Engineering Intern",
                            "company": "FinStack Systems",
                            "period": "May 2025 – Jul 2025",
                            "description": "Built FastAPI webhook processors and optimized PostgreSQL ledger queries by 38%.",
                        }
                    ]
                ),
                claimed_skills_json=json.dumps(
                    [
                        {"name": "Python", "level": 4},
                        {"name": "SQL", "level": 3},
                        {"name": "Git", "level": 3},
                        {"name": "React", "level": 2},
                        {"name": "Docker", "level": 2},
                    ]
                ),
                external_links_json=json.dumps(
                    {
                        "github": "https://github.com/aarav-sharma-dev",
                        "linkedin": "https://linkedin.com/in/aarav-sharma-dev",
                        "portfolio": "https://aaravsharma.dev",
                    }
                ),
                platform_profiles_json=json.dumps(
                    {
                        "github": {"connected": True, "username": "aarav-sharma-dev", "repos": 24, "commits": 412},
                        "leetcode": {"connected": True, "username": "aarav_lc", "solved": 215, "rating": 1760},
                        "codechef": {"connected": True, "username": "aarav_cc", "rating": 1680, "stars": "3★"},
                        "hackerrank": {"connected": False, "username": ""},
                    }
                ),
            )
        )

    if not db.query(StudentProfile).filter(StudentProfile.user_id == STUDENT_2_ID).first():
        db.add(
            StudentProfile(
                user_id=STUDENT_2_ID,
                headline="CS Undergrad · Data Engineering & SQL Analytics",
                about="Focused on Python data pipelines, SQL optimization, and reproducible ML workflows.",
                location="Bengaluru, India",
                college="IIIT Bangalore",
                degree="B.Tech Data Science",
                graduation_year="2026",
                claimed_skills_json=json.dumps([{"name": "Python", "level": 3}, {"name": "SQL", "level": 4}]),
                external_links_json=json.dumps({"github": "https://github.com/maya-lin-data"}),
            )
        )

    if db.query(StudentEvidenceItem).filter(StudentEvidenceItem.user_id == STUDENT_1_ID).count() == 0:
        db.add_all(
            [
                StudentEvidenceItem(
                    user_id=STUDENT_1_ID,
                    item_type="project",
                    title="Distributed Rate Limiter & Telemetry Gateway",
                    issuer_or_org="Personal Open Source",
                    category="Backend Systems",
                    description="Token-bucket rate limiter built in Python FastAPI with Redis-compatible sliding window and AST test coverage.",
                    skills_json=json.dumps(["python", "fastapi", "git"]),
                    date_label="2025-11",
                    external_url="https://github.com/aarav-sharma-dev/rate-limiter",
                    verification_status="Verified",
                    points_awarded=150.0,
                ),
                StudentEvidenceItem(
                    user_id=STUDENT_1_ID,
                    item_type="certificate",
                    title="PostgreSQL Query Performance & Indexing",
                    issuer_or_org="Coursera / University of Michigan",
                    category="Databases",
                    description="Completed hands-on indexing, EXPLAIN ANALYZE, and transaction isolation labs.",
                    skills_json=json.dumps(["sql"]),
                    date_label="2025-09",
                    credential_id="CERT-SQL-88421",
                    external_url="https://coursera.org/verify/CERT-SQL-88421",
                    verification_status="Verified",
                    points_awarded=100.0,
                ),
                StudentEvidenceItem(
                    user_id=STUDENT_1_ID,
                    item_type="achievement",
                    title="Smart India Hackathon Finalist — FinTech Track",
                    issuer_or_org="Ministry of Education",
                    category="Hackathons",
                    description="Led backend API architecture for real-time UPI fraud anomaly scoring.",
                    skills_json=json.dumps(["python", "sql"]),
                    date_label="2025-10",
                    verification_status="Verified",
                    points_awarded=200.0,
                ),
                StudentEvidenceItem(
                    user_id=STUDENT_1_ID,
                    item_type="course",
                    title="System Design & Clean Architecture in Python",
                    issuer_or_org="Credentia Academy",
                    category="Software Engineering",
                    description="Completed 6-week modular backend architecture track.",
                    skills_json=json.dumps(["python", "git"]),
                    date_label="2025-08",
                    verification_status="Pending Review",
                    points_awarded=0.0,
                ),
            ]
        )


def _seed_professional_data(db: Session) -> None:
    if not db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == PRO_ID).first():
        db.add(
            ProfessionalProfile(
                user_id=PRO_ID,
                full_name="Meera Deshmukh",
                headline="Senior Platform Engineer at NavaPay Infrastructure",
                current_designation="Senior Platform Engineer",
                company="NavaPay Infrastructure",
                location="Hyderabad, India",
                years_of_experience=7.0,
                biography=(
                    "Distributed systems and payment infrastructure engineer mentoring students "
                    "on backend scalability, SQL performance, and production incident response."
                ),
                areas_of_expertise=["Distributed Systems", "PostgreSQL", "FastAPI", "System Design"],
                available_for_mentoring=True,
                contact_email="professional@gti.local",
                is_public=True,
            )
        )

    if not db.query(RankingMemberProfile).filter(RankingMemberProfile.user_id == PRO_ID).first():
        db.add(
            RankingMemberProfile(
                user_id=PRO_ID,
                alias="horizon-5555",
                board="professional",
                goal_role="Staff Platform Engineer",
                language="en",
                claimed_skills_json=json.dumps(["python", "sql", "system-design", "git"]),
            )
        )

    if db.query(RankingSkillLevel).filter(RankingSkillLevel.user_id == PRO_ID).count() == 0:
        db.add_all(
            [
                RankingSkillLevel(
                    user_id=PRO_ID,
                    skill_name="python",
                    level=4,
                    status="Verified",
                    confidence="good",
                    plausible_range="[4, 4]",
                    why="7 years production Python architecture & verified portfolio review.",
                ),
                RankingSkillLevel(
                    user_id=PRO_ID,
                    skill_name="sql",
                    level=4,
                    status="Verified",
                    confidence="good",
                    plausible_range="[3, 4]",
                    why="Production PostgreSQL ledger sharding & high-throughput tuning.",
                ),
            ]
        )

    if db.query(RankingPointEvent).filter(RankingPointEvent.user_id == PRO_ID).count() == 0:
        db.add_all(
            [
                RankingPointEvent(
                    user_id=PRO_ID,
                    event_type="experience",
                    skill_name="python",
                    title="7+ years production Python & distributed payment infrastructure",
                    status="Verified",
                    confidence="good",
                    source_ref="pro-seed-exp-python",
                    event_date="2026-12-15",
                ),
                RankingPointEvent(
                    user_id=PRO_ID,
                    event_type="mentoring",
                    skill_name=None,
                    title="Verified mentoring session: Backend System Design",
                    status="Verified",
                    confidence="good",
                    target_user_id=STUDENT_1_ID,
                    source_ref="pro-seed-mentoring-1",
                    event_date="2026-12-18",
                ),
            ]
        )

    if db.query(ProfessionalExperience).filter(ProfessionalExperience.user_id == PRO_ID).count() == 0:
        db.add_all(
            [
                ProfessionalExperience(
                    user_id=PRO_ID,
                    job_title="Senior Platform Engineer",
                    company_name="NavaPay Infrastructure",
                    employment_type="full_time",
                    start_date=date(2022, 4, 1),
                    is_current=True,
                    description="Leading core settlement APIs handling 12k+ RPS with sub-30ms p99 latency.",
                    skills_used=["Python", "PostgreSQL", "FastAPI"],
                ),
                ProfessionalExperience(
                    user_id=PRO_ID,
                    job_title="Backend Software Engineer",
                    company_name="CloudLedger Labs",
                    employment_type="full_time",
                    start_date=date(2019, 6, 1),
                    end_date=date(2022, 3, 1),
                    is_current=False,
                    description="Built Python microservices and automated schema migrations.",
                    skills_used=["Python", "Docker"],
                ),
            ]
        )

    if db.query(ProfessionalEducation).filter(ProfessionalEducation.user_id == PRO_ID).count() == 0:
        db.add(
            ProfessionalEducation(
                user_id=PRO_ID,
                institution="NIT Surathkal",
                degree="B.Tech",
                field_of_study="Computer Science and Engineering",
                start_year=2015,
                graduation_year=2019,
            )
        )

    if db.query(ProfessionalCertification).filter(ProfessionalCertification.user_id == PRO_ID).count() == 0:
        db.add(
            ProfessionalCertification(
                user_id=PRO_ID,
                title="AWS Certified Solutions Architect – Professional",
                issuing_organization="Amazon Web Services",
                issue_date=date(2024, 2, 15),
                credential_id="AWS-PSA-99410",
            )
        )

    if db.query(ProfessionalSkill).filter(ProfessionalSkill.user_id == PRO_ID).count() == 0:
        db.add_all(
            [
                ProfessionalSkill(user_id=PRO_ID, skill_name="Python", skill_key="python", proficiency_level="expert", years_experience=7.0, is_verified=False),
                ProfessionalSkill(user_id=PRO_ID, skill_name="PostgreSQL", skill_key="postgresql", proficiency_level="expert", years_experience=6.0, is_verified=False),
                ProfessionalSkill(user_id=PRO_ID, skill_name="FastAPI", skill_key="fastapi", proficiency_level="advanced", years_experience=4.0, is_verified=False),
            ]
        )

    if db.query(ProfessionalPortfolioProject).filter(ProfessionalPortfolioProject.user_id == PRO_ID).count() == 0:
        db.add(
            ProfessionalPortfolioProject(
                user_id=PRO_ID,
                title="Zero-Downtime Ledger Sharding Playbook",
                description="Open-source migration tooling and benchmark suite for high-volume SQL tables.",
                technologies=["Python", "PostgreSQL", "Docker"],
                project_url="https://github.com/meera-deshmukh/ledger-sharding",
                github_url="https://github.com/meera-deshmukh/ledger-sharding",
            )
        )

    if db.query(ProfessionalMentorship).filter(ProfessionalMentorship.mentor_id == PRO_ID).count() == 0:
        db.add_all(
            [
                ProfessionalMentorship(
                    student_id=STUDENT_1_ID,
                    mentor_id=PRO_ID,
                    topic="Backend System Design & API Scalability",
                    message="Hi Meera, I'd love feedback on my FastAPI rate limiter architecture and backend interview prep.",
                    status="Accepted",
                    mentor_notes="Happy to mentor you! Let's review your architecture this week.",
                ),
                ProfessionalMentorship(
                    student_id=STUDENT_2_ID,
                    mentor_id=PRO_ID,
                    topic="SQL Indexing & Data Pipeline Optimization",
                    message="Looking for guidance on scaling analytical queries on large datasets.",
                    status="Requested",
                ),
            ]
        )

    if db.query(ProfessionalReferral).filter(ProfessionalReferral.professional_id == PRO_ID).count() == 0:
        db.add(
            ProfessionalReferral(
                student_id=STUDENT_1_ID,
                professional_id=PRO_ID,
                company_name="NavaPay Infrastructure",
                opportunity_title="Backend Engineer (New Grad)",
                message="Completed Level 3+ verified Python and SQL assessments on Credentia.",
                status="Submitted",
            )
        )


def _seed_company_and_jobs(db: Session) -> None:
    company = db.query(CompanyProfile).filter(CompanyProfile.owner_user_id == RECRUITER_ID).first()
    if not company:
        company = CompanyProfile(
            owner_user_id=RECRUITER_ID,
            name="NavaPay Technologies",
            logo_url="",
            industry="Fintech & Payment Infrastructure",
            location="Bengaluru, India",
            website="https://navapay.example.com",
            description=(
                "NavaPay builds high-throughput payment rails and developer APIs. "
                "We hire through Credentia's blind skill-first verification."
            ),
        )
        db.add(company)
        db.flush()

    if db.query(JobOpening).filter(JobOpening.company_id == company.company_id).count() == 0:
        job1 = JobOpening(
            company_id=company.company_id,
            recruiter_user_id=RECRUITER_ID,
            title="Backend Python & FastAPI Engineer",
            description="Design resilient payment microservices, optimize SQL queries, and ship clean tested APIs.",
            responsibilities_json=json.dumps(
                [
                    "Build and maintain FastAPI microservices with SQLite/PostgreSQL",
                    "Write automated integration tests and performance benchmarks",
                    "Collaborate with platform engineers on observability",
                ]
            ),
            required_skills_json=json.dumps(
                [
                    {"skill_name": "python", "min_level": 3, "weight": 1.5},
                    {"skill_name": "sql", "min_level": 2, "weight": 1.2},
                    {"skill_name": "git", "min_level": 2, "weight": 0.8},
                ]
            ),
            preferred_skills_json=json.dumps(["Docker", "Redis", "System Design"]),
            min_experience_years=0,
            location="Bengaluru, India",
            work_type="Hybrid",
            salary_range="₹14L – ₹20L / yr",
            deadline="2027-02-28",
            status="published",
        )
        job2 = JobOpening(
            company_id=company.company_id,
            recruiter_user_id=RECRUITER_ID,
            title="Data & SQL Analytics Engineer",
            description="Own settlement reconciliation pipelines, SQL reporting, and anomaly detection.",
            responsibilities_json=json.dumps(
                [
                    "Write optimized analytical SQL queries and data quality checks",
                    "Partner with product teams on KPI telemetry",
                ]
            ),
            required_skills_json=json.dumps(
                [
                    {"skill_name": "sql", "min_level": 3, "weight": 1.5},
                    {"skill_name": "python", "min_level": 2, "weight": 1.0},
                ]
            ),
            preferred_skills_json=json.dumps(["dbt", "Airflow"]),
            min_experience_years=1,
            location="Remote (India)",
            work_type="Remote",
            salary_range="₹12L – ₹18L / yr",
            deadline="2027-03-15",
            status="published",
        )
        db.add_all([job1, job2])
        db.flush()

        db.add(
            JobApplication(
                job_id=job1.job_id,
                candidate_user_id=STUDENT_1_ID,
                status="shortlisted",
                cover_note="Built a FastAPI distributed rate limiter and completed Level 3+ Python & SQL verification.",
                match_score=92.5,
                matched_skills_json=json.dumps([{"skill_name": "python", "level": 3}, {"skill_name": "sql", "level": 3}]),
                missing_skills_json=json.dumps([]),
                recruiter_feedback="Strong verified Python & SQL evidence in blind review.",
            )
        )


def _seed_social_and_notifications(db: Session) -> None:
    if db.query(SocialPost).count() == 0:
        p1 = SocialPost(
            author_id=STUDENT_1_ID,
            post_type="project",
            content=(
                "Just shipped my Distributed Rate Limiter & Telemetry Gateway in Python + FastAPI! "
                "Passed all hidden AST & edge-case checks on Credentia."
            ),
            external_url="https://github.com/aarav-sharma-dev/rate-limiter",
            tags_json=json.dumps(["Python", "FastAPI", "OpenSource"]),
        )
        p2 = SocialPost(
            author_id=PRO_ID,
            post_type="knowledge",
            content=(
                "Tip for students preparing for backend interviews: always inspect EXPLAIN ANALYZE "
                "before adding composite indexes. Understanding cardinality beats memorizing syntax."
            ),
            tags_json=json.dumps(["SQL", "SystemDesign", "Mentorship"]),
        )
        p3 = SocialPost(
            author_id=RECRUITER_ID,
            post_type="announcement",
            content=(
                "NavaPay Technologies is hiring Backend Python & Data Analytics Engineers via Credentia "
                "Blind Skill-First Matching. Apply directly on the Jobs board!"
            ),
            tags_json=json.dumps(["Hiring", "BlindRecruitment", "NavaPay"]),
        )
        db.add_all([p1, p2, p3])
        db.flush()

        db.add(PostLike(post_id=p1.post_id, user_id=PRO_ID))
        db.add(
            PostComment(
                post_id=p1.post_id,
                author_id=PRO_ID,
                content="Clean sliding-window implementation, Aarav! Great test coverage.",
            )
        )

    if db.query(UserConnection).count() == 0:
        db.add(
            UserConnection(
                requester_id=STUDENT_1_ID,
                recipient_id=PRO_ID,
                status="accepted",
            )
        )

    if db.query(Notification).count() == 0:
        db.add_all(
            [
                Notification(
                    user_id=STUDENT_1_ID,
                    actor_id=RECRUITER_ID,
                    kind="recruiter_feedback",
                    title="Application shortlisted at NavaPay Technologies",
                    message="Your blind application for Backend Python & FastAPI Engineer was shortlisted.",
                    link="/jobs",
                ),
                Notification(
                    user_id=PRO_ID,
                    actor_id=STUDENT_2_ID,
                    kind="mentorship_request",
                    title="New mentorship request",
                    message="Maya Lin requested mentorship on SQL Indexing & Data Pipeline Optimization.",
                    link="/professional",
                ),
                Notification(
                    user_id=RECRUITER_ID,
                    actor_id=STUDENT_1_ID,
                    kind="job_application",
                    title="New candidate shortlisted",
                    message="Aarav Sharma (blind alias) matched 92.5% on Backend Python & FastAPI Engineer.",
                    link="/company",
                ),
            ]
        )
