"""
Comprehensive API & data integrity tests for the Professional module (Developer 3).

Runs against an isolated temporary SQLite database and temporary resume folder
so `data/talent_intelligence.db` is never polluted or reset.
"""

import base64
import tempfile
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

import backend.models  # noqa: F401
import professional.models  # noqa: F401
from backend.database import Base, get_db
from backend.models import User, seed_default_users
from professional import service as pro_service
from professional.models import ProfessionalPointTransaction, ProfessionalSkill
from professional.router import router as professional_router

CANDIDATE_1 = "11111111-1111-4111-8111-111111111111"
CANDIDATE_2 = "22222222-2222-4222-8222-222222222222"
RECRUITER_1 = "33333333-3333-4333-8333-333333333333"
ADMIN_1 = "44444444-4444-4444-8444-444444444444"


@pytest.fixture()
def env(tmp_path: Path, monkeypatch):
    db_file = tmp_path / "test_gti.db"
    resumes_dir = tmp_path / "resumes"
    monkeypatch.setattr(pro_service, "RESUMES_DIR", resumes_dir)

    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def _fk(dbapi_conn, _record):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON;")
        cur.close()

    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    seed_db = TestingSession()
    try:
        seed_default_users(seed_db)
        # Add one more mentor user for leaderboard ranking tests
        seed_db.add(
            User(
                user_id="55555555-5555-4555-8555-555555555555",
                email="mentor2@gti.local",
                full_name="Priya Nair (Mentor 2)",
                role="candidate",
            )
        )
        seed_db.commit()
    finally:
        seed_db.close()

    app = FastAPI()
    app.include_router(professional_router, prefix="/api/v1/professional")

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    yield client, TestingSession, resumes_dir
    engine.dispose()


def _hdr(user_id: str) -> dict[str, str]:
    return {"X-User-Id": user_id}


def _create_profile(client: TestClient, user_id: str, name: str, mentor: bool = False):
    resp = client.put(
        f"/api/v1/professional/profiles/{user_id}",
        headers=_hdr(user_id),
        json={
            "full_name": name,
            "headline": "Senior Software Engineer",
            "current_designation": "Staff Engineer",
            "company": "Acme Labs",
            "location": "Bengaluru, IN",
            "years_of_experience": 7.5,
            "biography": "Building reliable distributed systems and mentoring early-career developers.",
            "areas_of_expertise": ["Python", "FastAPI", "System Design"],
            "linkedin_url": "https://linkedin.com/in/example",
            "github_url": "https://github.com/example",
            "available_for_mentoring": mentor,
            "contact_email": "pro@example.com",
            "contact_phone": "+91-9999999999",
            "is_public": True,
        },
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["data"]


def test_status_and_auth_guards(env):
    client, _, _ = env
    assert client.get("/api/v1/professional/status").status_code == 200

    # Missing X-User-Id
    r = client.put(
        f"/api/v1/professional/profiles/{CANDIDATE_1}",
        json={"full_name": "Unauthorized User"},
    )
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNAUTHORIZED"

    # Cross-user edit forbidden
    r2 = client.put(
        f"/api/v1/professional/profiles/{CANDIDATE_1}",
        headers=_hdr(CANDIDATE_2),
        json={"full_name": "Hijack Attempt"},
    )
    assert r2.status_code == 403
    assert r2.json()["error"]["code"] == "FORBIDDEN"


def test_profile_crud_completion_and_privacy(env):
    client, _, _ = env
    data = _create_profile(client, CANDIDATE_1, "Aarav Sharma", mentor=True)
    assert data["profile_completion"]["percentage"] > 40
    assert data["contact_phone"] == "+91-9999999999"

    # Public view hides contact_phone
    pub = client.get(f"/api/v1/professional/profiles/{CANDIDATE_1}/public")
    assert pub.status_code == 200
    assert pub.json()["data"]["profile"]["contact_phone"] is None

    # Partial update
    patched = client.patch(
        f"/api/v1/professional/profiles/{CANDIDATE_1}",
        headers=_hdr(CANDIDATE_1),
        json={"location": "Hyderabad, IN"},
    )
    assert patched.status_code == 200
    assert patched.json()["data"]["location"] == "Hyderabad, IN"

    # Invalid URL rejected
    bad = client.patch(
        f"/api/v1/professional/profiles/{CANDIDATE_1}",
        headers=_hdr(CANDIDATE_1),
        json={"github_url": "ftp://invalid.example.com"},
    )
    assert bad.status_code == 422



def test_private_profile_sections_require_owner_or_admin(env):
    client, _, _ = env
    _create_profile(client, CANDIDATE_1, "Aarav Sharma")

    section_urls = [
        f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences",
        f"/api/v1/professional/profiles/{CANDIDATE_1}/educations",
        f"/api/v1/professional/profiles/{CANDIDATE_1}/certifications",
        f"/api/v1/professional/profiles/{CANDIDATE_1}/skills",
        f"/api/v1/professional/profiles/{CANDIDATE_1}/portfolio",
    ]

    # Public profile sections remain anonymously readable.
    for url in section_urls:
        assert client.get(url).status_code == 200

    # Make the profile private.
    private_update = client.patch(
        f"/api/v1/professional/profiles/{CANDIDATE_1}",
        headers=_hdr(CANDIDATE_1),
        json={"is_public": False},
    )
    assert private_update.status_code == 200

    # Private sections must reject anonymous and unrelated users.
    for url in section_urls:
        assert client.get(url).status_code == 401
        assert client.get(url, headers=_hdr(CANDIDATE_2)).status_code == 403

        # Owner and admin retain access.
        assert client.get(url, headers=_hdr(CANDIDATE_1)).status_code == 200
        assert client.get(url, headers=_hdr(ADMIN_1)).status_code == 200


def test_experience_education_certifications_portfolio(env):
    client, _, _ = env
    _create_profile(client, CANDIDATE_1, "Aarav Sharma")

    # Experience
    exp = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences",
        headers=_hdr(CANDIDATE_1),
        json={
            "company_name": "Acme Labs",
            "job_title": "Backend Engineer",
            "employment_type": "full_time",
            "start_date": "2022-01-01",
            "is_current": True,
            "skills_used": ["Python", "SQL"],
        },
    )
    assert exp.status_code == 201
    exp_id = exp.json()["data"]["id"]
    assert client.get(f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences").json()["data"][0]["id"] == exp_id
    assert (
        client.put(
            f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences/{exp_id}",
            headers=_hdr(CANDIDATE_1),
            json={"job_title": "Lead Backend Engineer"},
        ).json()["data"]["job_title"]
        == "Lead Backend Engineer"
    )

    # Bad experience date range
    bad_exp = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences",
        headers=_hdr(CANDIDATE_1),
        json={
            "company_name": "Acme",
            "job_title": "Dev",
            "start_date": "2024-05-01",
            "end_date": "2023-01-01",
            "is_current": False,
        },
    )
    assert bad_exp.status_code == 422

    # Education
    edu = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/educations",
        headers=_hdr(CANDIDATE_1),
        json={
            "institution": "State Institute of Technology",
            "degree": "B.Tech",
            "field_of_study": "Computer Science",
            "start_year": 2018,
            "graduation_year": 2022,
        },
    )
    assert edu.status_code == 201
    edu_id = edu.json()["data"]["id"]
    assert client.delete(f"/api/v1/professional/profiles/{CANDIDATE_1}/educations/{edu_id}", headers=_hdr(CANDIDATE_1)).status_code == 200

    # Certification
    cert = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/certifications",
        headers=_hdr(CANDIDATE_1),
        json={
            "title": "AWS Certified Developer",
            "issuing_organization": "Amazon Web Services",
            "issue_date": "2024-01-10",
            "credential_url": "https://aws.amazon.com/verify/123",
            "status": "active",
            "skills": ["AWS", "Lambda"],
        },
    )
    assert cert.status_code == 201
    assert cert.json()["data"]["verification_source"] == "self_reported_credential_metadata"

    # Portfolio
    proj = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/portfolio",
        headers=_hdr(CANDIDATE_1),
        json={
            "title": "Realtime Analytics Engine",
            "description": "Streaming metrics aggregator",
            "technologies": ["Python", "FastAPI", "React"],
            "github_url": "https://github.com/example/analytics",
        },
    )
    assert proj.status_code == 201
    assert len(client.get(f"/api/v1/professional/profiles/{CANDIDATE_1}/portfolio").json()["data"]) == 1

    # Delete exp works
    assert client.delete(f"/api/v1/professional/profiles/{CANDIDATE_1}/experiences/{exp_id}", headers=_hdr(CANDIDATE_1)).status_code == 200


def test_skills_strictly_self_reported_and_db_constraint(env):
    client, SessionLocal, _ = env
    r = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/skills",
        headers=_hdr(CANDIDATE_1),
        json={"skill_name": "Python", "category": "Backend", "proficiency_level": "advanced"},
    )
    assert r.status_code == 201
    assert r.json()["data"]["source"] == "self_reported"
    assert r.json()["data"]["is_verified"] is False

    # Case-insensitive duplicate rejected
    dup = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/skills",
        headers=_hdr(CANDIDATE_1),
        json={"skill_name": "  python  "},
    )
    assert dup.status_code == 409

    # GET clearly separates self-reported vs unavailable verified skills
    res = client.get(f"/api/v1/professional/profiles/{CANDIDATE_1}/skills").json()["data"]
    assert res["assessment_module_available"] is False
    assert res["verified_skills"] == []
    assert len(res["self_reported_skills"]) == 1

    # DB-level CHECK constraint prevents fabricating is_verified=True
    db = SessionLocal()
    try:
        db.add(
            ProfessionalSkill(
                user_id=CANDIDATE_1,
                skill_name="Fabricated",
                skill_key="fabricated",
                source="assessment_verified",
                is_verified=True,
            )
        )
        with pytest.raises(IntegrityError):
            db.commit()
    finally:
        db.rollback()
        db.close()


def test_resume_external_link_and_validated_upload(env):
    client, _, resumes_dir = env

    # External URL
    ext = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes/link",
        headers=_hdr(CANDIDATE_1),
        json={
            "title": "Portfolio PDF Link",
            "file_name": "aarav_resume.pdf",
            "file_url": "https://example.com/aarav_resume.pdf",
        },
    )
    assert ext.status_code == 201
    assert ext.json()["data"]["storage_type"] == "external_url"
    assert ext.json()["data"]["download_url"] is None
    assert ext.json()["data"]["is_default"] is True

    # External resume download requires authentication; external URLs are not stored files.
    ext_id = ext.json()["data"]["id"]
    ext_url = f"/api/v1/professional/resumes/{ext_id}/download"
    assert client.get(ext_url).status_code == 401
    assert client.get(ext_url, headers=_hdr(CANDIDATE_2)).status_code == 403
    assert client.get(ext_url, headers=_hdr(CANDIDATE_1)).status_code == 400

    # Fake PDF rejected by magic bytes
    fake_b64 = base64.b64encode(b"not a real pdf file").decode("ascii")
    bad = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes/upload",
        headers=_hdr(CANDIDATE_1),
        json={"title": "Fake PDF", "file_name": "fake.pdf", "content_base64": fake_b64},
    )
    assert bad.status_code == 400

    # Unsupported extension rejected
    bad_ext = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes/upload",
        headers=_hdr(CANDIDATE_1),
        json={"title": "Script", "file_name": "bad.exe", "content_base64": fake_b64},
    )
    assert bad_ext.status_code == 400

    # Valid PDF upload succeeds & downloads
    valid_pdf = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
    valid_b64 = base64.b64encode(valid_pdf).decode("ascii")
    up = client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes/upload",
        headers=_hdr(CANDIDATE_1),
        json={
            "title": "Uploaded Resume",
            "file_name": "aarav_uploaded.pdf",
            "content_base64": valid_b64,
            "is_default": True,
        },
    )
    assert up.status_code == 201
    up_data = up.json()["data"]
    assert up_data["storage_type"] == "uploaded_file"
    assert up_data["is_default"] is True
    assert up_data["file_size_bytes"] == len(valid_pdf)
    assert len(list(resumes_dir.glob("*.pdf"))) == 1

    # Resume downloads are restricted to the owner or an admin.
    dl_url = up_data["download_url"]
    assert client.get(dl_url).status_code == 401
    assert client.get(dl_url, headers=_hdr(CANDIDATE_2)).status_code == 403

    dl = client.get(dl_url, headers=_hdr(CANDIDATE_1))
    assert dl.status_code == 200
    assert dl.content == valid_pdf

    # Delete removes disk file and promotes remaining resume to default
    assert client.delete(f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes/{up_data['id']}", headers=_hdr(CANDIDATE_1)).status_code == 200
    assert len(list(resumes_dir.glob("*.pdf"))) == 0
    list_url = f"/api/v1/professional/profiles/{CANDIDATE_1}/resumes"
    assert client.get(list_url).status_code == 401
    assert client.get(list_url, headers=_hdr(CANDIDATE_2)).status_code == 403

    remaining_response = client.get(list_url, headers=_hdr(CANDIDATE_1))
    assert remaining_response.status_code == 200
    remaining = remaining_response.json()["data"]
    assert len(remaining) == 1
    assert remaining[0]["is_default"] is True


def test_browse_students_and_opportunities_honesty(env):
    client, _, _ = env
    _create_profile(client, CANDIDATE_2, "Maya Lin")
    client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_2}/skills",
        headers=_hdr(CANDIDATE_2),
        json={"skill_name": "React"},
    )
    client.post(
        f"/api/v1/professional/profiles/{CANDIDATE_2}/educations",
        headers=_hdr(CANDIDATE_2),
        json={"institution": "National University", "degree": "B.Sc", "start_year": 2020},
    )

    resp = client.get("/api/v1/professional/students?skill=react&education=national").json()["data"]
    assert resp["assessment_module_available"] is False
    assert resp["meta"]["total_items"] == 1
    student = resp["items"][0]
    assert student["user_id"] == CANDIDATE_2
    assert student["verified_skills"] == []
    assert student["verification_status"] == "unavailable"

    # Verified-only filter honestly returns zero items
    ver_only = client.get("/api/v1/professional/students?verification_status=verified").json()["data"]
    assert ver_only["meta"]["total_items"] == 0

    # Student detail
    det = client.get(f"/api/v1/professional/students/{CANDIDATE_2}")
    assert det.status_code == 200
    assert det.json()["data"]["verified_skills_info"]["assessment_module_available"] is False

    # Opportunities honestly report recruitment_jobs missing
    opps = client.get("/api/v1/professional/opportunities").json()["data"]
    assert opps["recruitment_module_available"] is False
    assert opps["opportunities"] == []


def test_referrals_workflow_and_no_points(env):
    client, _, _ = env
    # Self-referral blocked
    assert (
        client.post(
            "/api/v1/professional/referrals",
            headers=_hdr(CANDIDATE_1),
            json={
                "student_id": CANDIDATE_1,
                "opportunity_title": "Intern",
                "message": "Referring myself should fail.",
            },
        ).status_code
        == 400
    )

    # Create valid referral
    r = client.post(
        "/api/v1/professional/referrals",
        headers=_hdr(CANDIDATE_1),
        json={
            "student_id": CANDIDATE_2,
            "opportunity_title": "Junior Python Engineer",
            "company_name": "Acme Labs",
            "message": "Strong portfolio in distributed queues.",
        },
    )
    assert r.status_code == 201
    ref_id = r.json()["data"]["id"]
    assert r.json()["data"]["status"] == "Submitted"
    assert r.json()["data"]["reward_points"] == 0

    # Referred student cannot update status
    assert (
        client.patch(
            f"/api/v1/professional/referrals/{ref_id}/status",
            headers=_hdr(CANDIDATE_2),
            json={"status": "Verified Hire"},
        ).status_code
        == 403
    )

    # Recruiter updates status Submitted -> Reviewed -> Verified Hire
    s1 = client.patch(
        f"/api/v1/professional/referrals/{ref_id}/status",
        headers=_hdr(RECRUITER_1),
        json={"status": "Reviewed", "note": "Initial screen scheduled"},
    )
    assert s1.status_code == 200
    assert s1.json()["data"]["status"] == "Reviewed"

    s2 = client.patch(
        f"/api/v1/professional/referrals/{ref_id}/status",
        headers=_hdr(RECRUITER_1),
        json={"status": "Verified Hire", "note": "Offer accepted"},
    )
    assert s2.status_code == 200
    assert len(s2.json()["data"]["status_history"]) == 3

    # No backward transition
    assert (
        client.patch(
            f"/api/v1/professional/referrals/{ref_id}/status",
            headers=_hdr(ADMIN_1),
            json={"status": "Submitted"},
        ).status_code
        == 400
    )

    # Zero points awarded for referrals
    pts = client.get(f"/api/v1/professional/points/{CANDIDATE_1}").json()["data"]
    assert pts["total_points"] == 0


def test_mentorship_points_monthly_cap_duplicate_guard_and_leaderboard(env):
    client, SessionLocal, _ = env
    MENTOR_2 = "55555555-5555-4555-8555-555555555555"
    _create_profile(client, CANDIDATE_1, "Aarav Sharma", mentor=True)
    _create_profile(client, MENTOR_2, "Priya Nair", mentor=True)
    _create_profile(client, CANDIDATE_2, "Maya Lin", mentor=False)

    # Non-mentor cannot be requested
    assert (
        client.post(
            "/api/v1/professional/mentorships",
            headers=_hdr(CANDIDATE_1),
            json={"mentor_id": CANDIDATE_2, "topic": "Invalid mentor"},
        ).status_code
        == 400
    )

    # Self-mentorship blocked
    assert (
        client.post(
            "/api/v1/professional/mentorships",
            headers=_hdr(CANDIDATE_1),
            json={"mentor_id": CANDIDATE_1, "topic": "Self mentorship"},
        ).status_code
        == 400
    )

    def run_full_session(mentor_id: str, student_id: str, topic: str):
        req = client.post(
            "/api/v1/professional/mentorships",
            headers=_hdr(student_id),
            json={"mentor_id": mentor_id, "topic": topic, "message": "Looking forward to feedback"},
        )
        assert req.status_code == 201
        mid = req.json()["data"]["id"]

        # Only mentor can accept
        assert client.post(f"/api/v1/professional/mentorships/{mid}/accept", headers=_hdr(student_id)).status_code == 403
        assert client.post(f"/api/v1/professional/mentorships/{mid}/accept", headers=_hdr(mentor_id)).status_code == 200

        # Schedule
        sched = client.post(
            f"/api/v1/professional/mentorships/{mid}/schedule",
            headers=_hdr(mentor_id),
            json={
                "scheduled_at": "2026-12-22T10:00:00Z",
                "session_link": "https://meet.example.com/session",
            },
        )
        assert sched.status_code == 200

        # Mentor completes -> ZERO points awarded!
        comp = client.post(
            f"/api/v1/professional/mentorships/{mid}/complete",
            headers=_hdr(mentor_id),
            json={"mentor_notes": "Great discussion"},
        )
        assert comp.status_code == 200
        assert comp.json()["data"]["status"] == "Completed"
        assert comp.json()["data"]["points_awarded"] is False
        assert comp.json()["data"]["awaiting_student_confirmation"] is True

        # Mentor cannot self-confirm
        assert (
            client.post(
                f"/api/v1/professional/mentorships/{mid}/confirm",
                headers=_hdr(mentor_id),
                json={"student_feedback": "Fake confirm"},
            ).status_code
            == 403
        )

        # Student confirms
        conf = client.post(
            f"/api/v1/professional/mentorships/{mid}/confirm",
            headers=_hdr(student_id),
            json={"student_feedback": "Very helpful"},
        )
        assert conf.status_code == 200
        return mid, conf.json()["data"]

    # Sessions 1 & 2 for CANDIDATE_1 (100 points)
    m1_id, m1 = run_full_session(CANDIDATE_1, CANDIDATE_2, "API Design")
    assert m1["points_awarded"] is True
    assert m1["points_amount"] == 50

    # Duplicate confirmation blocked with 409
    dup_conf = client.post(
        f"/api/v1/professional/mentorships/{m1_id}/confirm",
        headers=_hdr(CANDIDATE_2),
        json={},
    )
    assert dup_conf.status_code == 409

    # DB UNIQUE constraint blocks duplicate transaction insertion directly
    db = SessionLocal()
    try:
        db.add(
            ProfessionalPointTransaction(
                professional_id=CANDIDATE_1,
                mentorship_id=m1_id,
                student_id=CANDIDATE_2,
                credit_month="2026-12",
                points=50,
                reason="Duplicate test",
            )
        )
        with pytest.raises(IntegrityError):
            db.commit()
    finally:
        db.rollback()
        db.close()

    _, m2 = run_full_session(CANDIDATE_1, CANDIDATE_2, "SQLite Transactions")
    assert m2["points_awarded"] is True

    # Session 3 for MENTOR_2 with same student (hits 3rd credited session for CANDIDATE_2 in month!)
    _, m3 = run_full_session(MENTOR_2, CANDIDATE_2, "React Architecture")
    assert m3["points_awarded"] is True

    # Session 4 for MENTOR_2 with same student in SAME month -> 0 points (monthly cap = 3!)
    _, m4 = run_full_session(MENTOR_2, CANDIDATE_2, "Extra Session Over Cap")
    assert m4["points_awarded"] is False
    assert m4["points_amount"] == 0
    assert "Monthly limit reached" in m4["points_skip_reason"]

    # Verify points totals
    p1 = client.get(f"/api/v1/professional/points/{CANDIDATE_1}").json()["data"]
    p2 = client.get(f"/api/v1/professional/points/{MENTOR_2}").json()["data"]
    assert p1["total_points"] == 100
    assert p1["confirmed_mentorship_sessions"] == 2
    assert p2["total_points"] == 50
    assert p2["confirmed_mentorship_sessions"] == 2
    assert p2["credited_sessions"] == 1

    # Verify leaderboard order
    lb = client.get("/api/v1/professional/leaderboard").json()["data"]["items"]
    assert len(lb) == 2
    assert lb[0]["professional_id"] == CANDIDATE_1
    assert lb[0]["rank"] == 1
    assert lb[0]["total_points"] == 100
    assert lb[1]["professional_id"] == MENTOR_2
    assert lb[1]["rank"] == 2
    assert lb[1]["total_points"] == 50

    # Private profiles must not appear on the public leaderboard.
    private_update = client.patch(
        f"/api/v1/professional/profiles/{MENTOR_2}",
        headers=_hdr(MENTOR_2),
        json={"is_public": False},
    )
    assert private_update.status_code == 200

    private_lb = client.get("/api/v1/professional/leaderboard").json()["data"]["items"]
    assert [item["professional_id"] for item in private_lb] == [CANDIDATE_1]
    assert private_lb[0]["rank"] == 1

    # Verify dashboard summary reflects real data
    dash = client.get(f"/api/v1/professional/dashboard/{CANDIDATE_1}", headers=_hdr(CANDIDATE_1)).json()["data"]
    assert dash["total_points"] == 100
    assert dash["mentorship_stats"]["confirmed_sessions"] == 2
    assert len(dash["recent_activities"]) > 0

    # Reject & cancel flows
    rej_req = client.post(
        "/api/v1/professional/mentorships",
        headers=_hdr(CANDIDATE_2),
        json={"mentor_id": CANDIDATE_1, "topic": "To reject"},
    ).json()["data"]["id"]
    assert (
        client.post(
            f"/api/v1/professional/mentorships/{rej_req}/reject",
            headers=_hdr(CANDIDATE_1),
            json={"mentor_notes": "Schedule full"},
        ).json()["data"]["status"]
        == "Rejected"
    )

    can_req = client.post(
        "/api/v1/professional/mentorships",
        headers=_hdr(CANDIDATE_2),
        json={"mentor_id": CANDIDATE_1, "topic": "To cancel"},
    ).json()["data"]["id"]
    assert (
        client.post(
            f"/api/v1/professional/mentorships/{can_req}/cancel",
            headers=_hdr(CANDIDATE_2),
        ).json()["data"]["status"]
        == "Cancelled"
    )
