"""
Business logic and database operations for the Professional module (Developer 3).

All operations reuse the shared SQLite database session (`Session`) and the
shared `users` table. Cross-module data (Developer 1's `assessment_*` verified
skills and Developer 4's `recruitment_*` jobs) is inspected read-only and never
fabricated or duplicated.
"""

import base64
import binascii
import math
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import func, inspect, or_, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.database import DATA_DIR
from backend.models import User
from professional.models import (
    ProfessionalCertification,
    ProfessionalEducation,
    ProfessionalExperience,
    ProfessionalMentorship,
    ProfessionalPointTransaction,
    ProfessionalPortfolioProject,
    ProfessionalProfile,
    ProfessionalReferral,
    ProfessionalResume,
    ProfessionalSkill,
    utc_now,
)
from professional.schemas import (
    CertificationCreate,
    CertificationUpdate,
    EducationCreate,
    EducationUpdate,
    ExperienceCreate,
    ExperienceUpdate,
    MentorshipCompleteRequest,
    MentorshipConfirmRequest,
    MentorshipRejectRequest,
    MentorshipRequestCreate,
    MentorshipScheduleUpdate,
    PortfolioProjectCreate,
    PortfolioProjectUpdate,
    ProfilePatch,
    ProfileUpsert,
    ReferralCreate,
    ReferralStatus,
    ReferralStatusUpdate,
    ResumeLinkCreate,
    ResumeUpdate,
    ResumeUploadCreate,
    SkillCreate,
    SkillUpdate,
)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

MENTORSHIP_REWARD_POINTS = 50
MAX_CREDITED_SESSIONS_PER_STUDENT_PER_MONTH = 3

RESUMES_DIR = DATA_DIR / "resumes"
MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_RESUME_EXTENSIONS = {
    ".pdf": ("application/pdf", [b"%PDF-"]),
    ".doc": ("application/msword", [b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"]),
    ".docx": (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [b"PK\x03\x04"],
    ),
}

ALLOWED_REFERRAL_STATUS_TRANSITIONS = {
    "Submitted": {"Submitted", "Reviewed", "Verified Hire"},
    "Reviewed": {"Reviewed", "Verified Hire"},
    "Verified Hire": {"Verified Hire"},
}


class ProfessionalError(Exception):
    """Domain error mapped directly to the shared APIResponse error envelope."""

    def __init__(self, status_code: int, code: str, message: str, details: str | None = None):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or message


# ---------------------------------------------------------------------------
# Serialization helpers
# ---------------------------------------------------------------------------


def _iso_utc(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt.isoformat().replace("+00:00", "Z")


def _normalize_skill_key(name: str) -> str:
    return re.sub(r"\s+", " ", name.strip().lower())


def _safe_filename(name: str) -> str:
    base = Path(name).name.strip()
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base)
    return cleaned or "resume.pdf"


def _paginate(items: list[Any], page: int, page_size: int) -> dict[str, Any]:
    total_items = len(items)
    total_pages = math.ceil(total_items / page_size) if total_items > 0 else 0
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "items": items[start:end],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": total_pages,
        },
    }


def _ensure_user_exists(db: Session, user_id: str, label: str = "User") -> User:
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise ProfessionalError(
            status_code=404,
            code="RESOURCE_NOT_FOUND",
            message=f"{label} not found.",
            details=f"No user record exists for user_id {user_id}.",
        )
    return user


def _user_brief(user: User | None, profile: ProfessionalProfile | None = None) -> dict[str, Any] | None:
    if user is None:
        return None
    return {
        "user_id": user.user_id,
        "full_name": profile.full_name if profile else user.full_name,
        "email": user.email,
        "role": user.role,
        "headline": profile.headline if profile else None,
        "current_designation": profile.current_designation if profile else None,
        "company": profile.company if profile else None,
        "location": profile.location if profile else None,
        "profile_photo_url": profile.profile_photo_url if profile else None,
        "available_for_mentoring": bool(profile.available_for_mentoring) if profile else False,
    }


# ---------------------------------------------------------------------------
# Profile completion calculator
# ---------------------------------------------------------------------------


def calculate_profile_completion(db: Session, user_id: str) -> dict[str, Any]:
    """Compute weighted profile completion percentage with exact missing items."""
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    exp_count = (
        db.query(func.count(ProfessionalExperience.id))
        .filter(ProfessionalExperience.user_id == user_id)
        .scalar()
        or 0
    )
    edu_count = (
        db.query(func.count(ProfessionalEducation.id))
        .filter(ProfessionalEducation.user_id == user_id)
        .scalar()
        or 0
    )
    cert_count = (
        db.query(func.count(ProfessionalCertification.id))
        .filter(ProfessionalCertification.user_id == user_id)
        .scalar()
        or 0
    )
    skill_count = (
        db.query(func.count(ProfessionalSkill.id))
        .filter(ProfessionalSkill.user_id == user_id)
        .scalar()
        or 0
    )
    proj_count = (
        db.query(func.count(ProfessionalPortfolioProject.id))
        .filter(ProfessionalPortfolioProject.user_id == user_id)
        .scalar()
        or 0
    )
    resume_count = (
        db.query(func.count(ProfessionalResume.id))
        .filter(ProfessionalResume.user_id == user_id)
        .scalar()
        or 0
    )

    checks = [
        ("Basic profile (name & headline)", 15, bool(profile and profile.full_name and profile.headline)),
        ("Current role & company", 10, bool(profile and profile.current_designation and profile.company)),
        ("Location", 5, bool(profile and profile.location)),
        ("Professional biography", 10, bool(profile and profile.biography and len(profile.biography.strip()) >= 20)),
        ("Profile photo URL", 5, bool(profile and profile.profile_photo_url)),
        ("Areas of expertise", 5, bool(profile and len(profile.areas_of_expertise or []) > 0)),
        (
            "Online links (LinkedIn, GitHub, or Portfolio)",
            5,
            bool(profile and (profile.linkedin_url or profile.github_url or profile.portfolio_url)),
        ),
        ("Contact email", 5, bool(profile and profile.contact_email)),
        ("Work experience entry", 10, exp_count > 0),
        ("Education entry", 5, edu_count > 0),
        ("Certification entry", 5, cert_count > 0),
        ("Self-reported skills", 5, skill_count > 0),
        ("Portfolio project", 10, proj_count > 0),
        ("Resume metadata or upload", 5, resume_count > 0),
    ]

    completed_weight = sum(weight for _, weight, ok in checks if ok)
    total_weight = sum(weight for _, weight, _ in checks)
    completed_items = [label for label, _, ok in checks if ok]
    missing_items = [label for label, _, ok in checks if not ok]
    percentage = round((completed_weight / total_weight) * 100, 2) if total_weight else 0.0

    return {
        "percentage": percentage,
        "completed_count": len(completed_items),
        "total_checks": len(checks),
        "completed_items": completed_items,
        "missing_items": missing_items,
    }


def serialize_profile(
    db: Session,
    profile: ProfessionalProfile,
    include_private_contact: bool = True,
) -> dict[str, Any]:
    completion = calculate_profile_completion(db, profile.user_id)
    data = {
        "user_id": profile.user_id,
        "full_name": profile.full_name,
        "headline": profile.headline,
        "profile_photo_url": profile.profile_photo_url,
        "current_designation": profile.current_designation,
        "company": profile.company,
        "location": profile.location,
        "years_of_experience": float(profile.years_of_experience or 0.0),
        "biography": profile.biography,
        "areas_of_expertise": list(profile.areas_of_expertise or []),
        "linkedin_url": profile.linkedin_url,
        "github_url": profile.github_url,
        "portfolio_url": profile.portfolio_url,
        "available_for_mentoring": bool(profile.available_for_mentoring),
        "is_public": bool(profile.is_public),
        "profile_completion": completion,
        "created_at": _iso_utc(profile.created_at),
        "updated_at": _iso_utc(profile.updated_at),
    }
    if include_private_contact:
        data["contact_email"] = profile.contact_email
        data["contact_phone"] = profile.contact_phone
    else:
        data["contact_email"] = profile.contact_email
        data["contact_phone"] = None
    return data


def serialize_experience(item: ProfessionalExperience) -> dict[str, Any]:
    return {
        "id": item.id,
        "user_id": item.user_id,
        "company_name": item.company_name,
        "job_title": item.job_title,
        "employment_type": item.employment_type,
        "start_date": item.start_date.isoformat() if item.start_date else None,
        "end_date": item.end_date.isoformat() if item.end_date else None,
        "is_current": bool(item.is_current),
        "description": item.description,
        "skills_used": list(item.skills_used or []),
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_education(item: ProfessionalEducation) -> dict[str, Any]:
    return {
        "id": item.id,
        "user_id": item.user_id,
        "institution": item.institution,
        "degree": item.degree,
        "field_of_study": item.field_of_study,
        "start_year": item.start_year,
        "graduation_year": item.graduation_year,
        "description": item.description,
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_certification(item: ProfessionalCertification) -> dict[str, Any]:
    return {
        "id": item.id,
        "user_id": item.user_id,
        "title": item.title,
        "issuing_organization": item.issuing_organization,
        "issue_date": item.issue_date.isoformat() if item.issue_date else None,
        "expiry_date": item.expiry_date.isoformat() if item.expiry_date else None,
        "credential_id": item.credential_id,
        "credential_url": item.credential_url,
        "status": item.status,
        "skills": list(item.skills or []),
        "verification_source": "self_reported_credential_metadata",
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_skill(item: ProfessionalSkill) -> dict[str, Any]:
    return {
        "id": item.id,
        "user_id": item.user_id,
        "skill_name": item.skill_name,
        "category": item.category,
        "proficiency_level": item.proficiency_level,
        "years_experience": float(item.years_experience) if item.years_experience is not None else None,
        "source": "self_reported",
        "is_verified": False,
        "verification_status": "self_reported",
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_project(item: ProfessionalPortfolioProject) -> dict[str, Any]:
    return {
        "id": item.id,
        "user_id": item.user_id,
        "title": item.title,
        "description": item.description,
        "technologies": list(item.technologies or []),
        "project_url": item.project_url,
        "github_url": item.github_url,
        "image_url": item.image_url,
        "completion_date": item.completion_date.isoformat() if item.completion_date else None,
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_resume(item: ProfessionalResume) -> dict[str, Any]:
    download_url = (
        f"/api/v1/professional/resumes/{item.id}/download"
        if item.storage_type == "uploaded_file" and item.stored_file_path
        else None
    )
    return {
        "id": item.id,
        "user_id": item.user_id,
        "title": item.title,
        "file_name": item.file_name,
        "storage_type": item.storage_type,
        "file_url": item.file_url,
        "download_url": download_url,
        "mime_type": item.mime_type,
        "file_size_bytes": item.file_size_bytes,
        "is_default": bool(item.is_default),
        "uploaded_at": _iso_utc(item.uploaded_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_referral(db: Session, item: ProfessionalReferral) -> dict[str, Any]:
    pro_user = db.query(User).filter(User.user_id == item.professional_id).first()
    stu_user = db.query(User).filter(User.user_id == item.student_id).first()
    pro_profile = (
        db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == item.professional_id).first()
    )
    stu_profile = (
        db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == item.student_id).first()
    )
    return {
        "id": item.id,
        "professional_id": item.professional_id,
        "student_id": item.student_id,
        "professional": _user_brief(pro_user, pro_profile),
        "student": _user_brief(stu_user, stu_profile),
        "opportunity_id": item.opportunity_id,
        "opportunity_title": item.opportunity_title,
        "company_name": item.company_name,
        "message": item.message,
        "status": item.status,
        "status_history": list(item.status_history or []),
        "reward_points": 0,
        "reward_note": "Referral reward points are intentionally disabled pending team PRD alignment.",
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_mentorship(db: Session, item: ProfessionalMentorship) -> dict[str, Any]:
    mentor_user = db.query(User).filter(User.user_id == item.mentor_id).first()
    student_user = db.query(User).filter(User.user_id == item.student_id).first()
    mentor_profile = (
        db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == item.mentor_id).first()
    )
    student_profile = (
        db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == item.student_id).first()
    )
    return {
        "id": item.id,
        "mentor_id": item.mentor_id,
        "student_id": item.student_id,
        "mentor": _user_brief(mentor_user, mentor_profile),
        "student": _user_brief(student_user, student_profile),
        "topic": item.topic,
        "message": item.message,
        "status": item.status,
        "scheduled_at": _iso_utc(item.scheduled_at),
        "session_link": item.session_link,
        "mentor_notes": item.mentor_notes,
        "mentor_completed_at": _iso_utc(item.mentor_completed_at),
        "student_confirmed_at": _iso_utc(item.student_confirmed_at),
        "student_feedback": item.student_feedback,
        "awaiting_student_confirmation": bool(
            item.status == "Completed" and item.mentor_completed_at and not item.student_confirmed_at
        ),
        "points_awarded": bool(item.points_awarded),
        "points_amount": MENTORSHIP_REWARD_POINTS if item.points_awarded else 0,
        "points_skip_reason": item.points_skip_reason,
        "created_at": _iso_utc(item.created_at),
        "updated_at": _iso_utc(item.updated_at),
    }


def serialize_point_tx(db: Session, item: ProfessionalPointTransaction) -> dict[str, Any]:
    student_user = db.query(User).filter(User.user_id == item.student_id).first()
    mentorship = (
        db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == item.mentorship_id).first()
    )
    return {
        "id": item.id,
        "professional_id": item.professional_id,
        "mentorship_id": item.mentorship_id,
        "student_id": item.student_id,
        "student_name": student_user.full_name if student_user else None,
        "mentorship_topic": mentorship.topic if mentorship else None,
        "credit_month": item.credit_month,
        "points": item.points,
        "reason": item.reason,
        "created_at": _iso_utc(item.created_at),
    }


# ---------------------------------------------------------------------------
# Cross-module read-only inspection (NEVER fabricates verified data)
# ---------------------------------------------------------------------------


def _table_names(db: Session) -> set[str]:
    bind = db.get_bind()
    return set(inspect(bind).get_table_names())


def get_verified_skills_from_assessment(db: Session, user_id: str) -> dict[str, Any]:
    """
    Read-only adapter checking whether Developer 1's `assessment/` module
    has published verified skill tables in the shared SQLite database.

    When absent, returns an honest unavailable status and empty lists.
    """
    tables = _table_names(db)
    assessment_tables = sorted(t for t in tables if t.startswith("assessment_"))
    if not assessment_tables:
        return {
            "assessment_module_available": False,
            "verification_status": "unavailable",
            "status_message": (
                "Assessment module (Developer 1) has not published verified skill "
                "tables in the shared database yet. Only self-reported skills are available."
            ),
            "verified_skills": [],
            "evidence_summaries": [],
        }

    # If a standardized table appears later, surface honest metadata without inventing records.
    return {
        "assessment_module_available": True,
        "verification_status": "no_contract_mapped",
        "status_message": (
            f"Detected assessment tables ({', '.join(assessment_tables)}). "
            "Connect the agreed Developer 1 read interface to display verified skill records."
        ),
        "verified_skills": [],
        "evidence_summaries": [],
    }


def list_opportunities_from_recruitment(db: Session) -> dict[str, Any]:
    """
    Read-only adapter checking whether Developer 4's `recruitment_jobs` table exists.
    Never fabricates job listings.
    """
    tables = _table_names(db)
    if "recruitment_jobs" not in tables:
        return {
            "recruitment_module_available": False,
            "status_message": (
                "Recruitment module (Developer 4) has not published job postings yet. "
                "You can submit a referral with an opportunity title and optional reference ID."
            ),
            "opportunities": [],
        }

    inspector = inspect(db.get_bind())
    columns = {col["name"] for col in inspector.get_columns("recruitment_jobs")}
    if not {"id", "title"}.issubset(columns):
        return {
            "recruitment_module_available": True,
            "status_message": "recruitment_jobs table detected, but expected columns (id, title) were not found.",
            "opportunities": [],
        }

    company_expr = "company_name" if "company_name" in columns else "NULL AS company_name"
    rows = db.execute(text(f"SELECT id, title, {company_expr} FROM recruitment_jobs LIMIT 100")).fetchall()
    return {
        "recruitment_module_available": True,
        "status_message": "Loaded live opportunities from recruitment_jobs.",
        "opportunities": [
            {"id": str(r[0]), "title": str(r[1]), "company_name": str(r[2]) if r[2] else None}
            for r in rows
        ],
    }


# ---------------------------------------------------------------------------
# Profile CRUD
# ---------------------------------------------------------------------------


def get_profile(db: Session, user_id: str, viewer_user_id: str | None = None) -> dict[str, Any]:
    _ensure_user_exists(db, user_id, "Profile user")
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    if not profile:
        raise ProfessionalError(
            status_code=404,
            code="RESOURCE_NOT_FOUND",
            message="Professional profile not found.",
            details=f"No professional profile has been created for user_id {user_id}.",
        )
    include_private = viewer_user_id == user_id
    if not profile.is_public and not include_private:
        raise ProfessionalError(
            status_code=403,
            code="FORBIDDEN",
            message="This professional profile is private.",
        )
    return serialize_profile(db, profile, include_private_contact=include_private)


def get_public_profile_bundle(db: Session, user_id: str) -> dict[str, Any]:
    """Full public profile bundle including experience, education, certs, skills, portfolio, and verified data."""
    user = _ensure_user_exists(db, user_id, "User")
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    if profile and not profile.is_public:
        raise ProfessionalError(
            status_code=403,
            code="FORBIDDEN",
            message="This profile is set to private.",
        )

    experiences = (
        db.query(ProfessionalExperience)
        .filter(ProfessionalExperience.user_id == user_id)
        .order_by(ProfessionalExperience.is_current.desc(), ProfessionalExperience.start_date.desc())
        .all()
    )
    educations = (
        db.query(ProfessionalEducation)
        .filter(ProfessionalEducation.user_id == user_id)
        .order_by(ProfessionalEducation.start_year.desc())
        .all()
    )
    certifications = (
        db.query(ProfessionalCertification)
        .filter(ProfessionalCertification.user_id == user_id)
        .order_by(ProfessionalCertification.issue_date.desc())
        .all()
    )
    self_skills = (
        db.query(ProfessionalSkill)
        .filter(ProfessionalSkill.user_id == user_id)
        .order_by(ProfessionalSkill.skill_name.asc())
        .all()
    )
    projects = (
        db.query(ProfessionalPortfolioProject)
        .filter(ProfessionalPortfolioProject.user_id == user_id)
        .order_by(ProfessionalPortfolioProject.completion_date.desc().nullslast(), ProfessionalPortfolioProject.created_at.desc())
        .all()
    )
    assessment = get_verified_skills_from_assessment(db, user_id)
    total_points = get_total_points(db, user_id)
    confirmed_sessions = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            ProfessionalMentorship.mentor_id == user_id,
            ProfessionalMentorship.student_confirmed_at.isnot(None),
        )
        .scalar()
        or 0
    )

    return {
        "user": _user_brief(user, profile),
        "profile": serialize_profile(db, profile, include_private_contact=False) if profile else None,
        "experiences": [serialize_experience(e) for e in experiences],
        "educations": [serialize_education(e) for e in educations],
        "certifications": [serialize_certification(c) for c in certifications],
        "self_reported_skills": [serialize_skill(s) for s in self_skills],
        "verified_skills_info": assessment,
        "portfolio_projects": [serialize_project(p) for p in projects],
        "stats": {
            "total_points": total_points,
            "confirmed_mentorship_sessions": confirmed_sessions,
        },
    }


def upsert_profile(db: Session, user_id: str, payload: ProfileUpsert) -> dict[str, Any]:
    _ensure_user_exists(db, user_id, "User")
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    data = payload.model_dump()
    if profile:
        for key, value in data.items():
            setattr(profile, key, value)
        profile.updated_at = utc_now()
    else:
        profile = ProfessionalProfile(user_id=user_id, **data)
        db.add(profile)
    db.commit()
    db.refresh(profile)
    return serialize_profile(db, profile, include_private_contact=True)


def patch_profile(db: Session, user_id: str, payload: ProfilePatch) -> dict[str, Any]:
    _ensure_user_exists(db, user_id, "User")
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    if not profile:
        raise ProfessionalError(
            status_code=404,
            code="RESOURCE_NOT_FOUND",
            message="Professional profile not found. Create a profile first.",
        )
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(profile, key, value)
    profile.updated_at = utc_now()
    db.commit()
    db.refresh(profile)
    return serialize_profile(db, profile, include_private_contact=True)


# ---------------------------------------------------------------------------
# Experience CRUD
# ---------------------------------------------------------------------------


def list_experiences(db: Session, user_id: str) -> list[dict[str, Any]]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalExperience)
        .filter(ProfessionalExperience.user_id == user_id)
        .order_by(ProfessionalExperience.is_current.desc(), ProfessionalExperience.start_date.desc())
        .all()
    )
    return [serialize_experience(r) for r in rows]


def create_experience(db: Session, user_id: str, payload: ExperienceCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    data = payload.model_dump()
    data["employment_type"] = payload.employment_type.value
    record = ProfessionalExperience(user_id=user_id, **data)
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_experience(record)


def update_experience(db: Session, user_id: str, exp_id: str, payload: ExperienceUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalExperience)
        .filter(ProfessionalExperience.id == exp_id, ProfessionalExperience.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Experience record not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "employment_type" in updates and updates["employment_type"] is not None:
        updates["employment_type"] = updates["employment_type"].value
    for key, value in updates.items():
        setattr(record, key, value)
    if record.is_current:
        record.end_date = None
    elif record.end_date and record.end_date < record.start_date:
        raise ProfessionalError(400, "BAD_REQUEST", "end_date cannot be earlier than start_date.")
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_experience(record)


def delete_experience(db: Session, user_id: str, exp_id: str) -> None:
    record = (
        db.query(ProfessionalExperience)
        .filter(ProfessionalExperience.id == exp_id, ProfessionalExperience.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Experience record not found.")
    db.delete(record)
    db.commit()


# ---------------------------------------------------------------------------
# Education CRUD
# ---------------------------------------------------------------------------


def list_educations(db: Session, user_id: str) -> list[dict[str, Any]]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalEducation)
        .filter(ProfessionalEducation.user_id == user_id)
        .order_by(ProfessionalEducation.start_year.desc())
        .all()
    )
    return [serialize_education(r) for r in rows]


def create_education(db: Session, user_id: str, payload: EducationCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    record = ProfessionalEducation(user_id=user_id, **payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_education(record)


def update_education(db: Session, user_id: str, edu_id: str, payload: EducationUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalEducation)
        .filter(ProfessionalEducation.id == edu_id, ProfessionalEducation.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Education record not found.")
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(record, key, value)
    if record.graduation_year is not None and record.graduation_year < record.start_year:
        raise ProfessionalError(400, "BAD_REQUEST", "graduation_year cannot be earlier than start_year.")
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_education(record)


def delete_education(db: Session, user_id: str, edu_id: str) -> None:
    record = (
        db.query(ProfessionalEducation)
        .filter(ProfessionalEducation.id == edu_id, ProfessionalEducation.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Education record not found.")
    db.delete(record)
    db.commit()


# ---------------------------------------------------------------------------
# Certifications CRUD
# ---------------------------------------------------------------------------


def list_certifications(db: Session, user_id: str) -> list[dict[str, Any]]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalCertification)
        .filter(ProfessionalCertification.user_id == user_id)
        .order_by(ProfessionalCertification.issue_date.desc())
        .all()
    )
    return [serialize_certification(r) for r in rows]


def create_certification(db: Session, user_id: str, payload: CertificationCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    data = payload.model_dump()
    data["status"] = payload.status.value
    record = ProfessionalCertification(user_id=user_id, **data)
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_certification(record)


def update_certification(db: Session, user_id: str, cert_id: str, payload: CertificationUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalCertification)
        .filter(ProfessionalCertification.id == cert_id, ProfessionalCertification.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Certification record not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "status" in updates and updates["status"] is not None:
        updates["status"] = updates["status"].value
    for key, value in updates.items():
        setattr(record, key, value)
    if record.expiry_date and record.expiry_date < record.issue_date:
        raise ProfessionalError(400, "BAD_REQUEST", "expiry_date cannot be earlier than issue_date.")
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_certification(record)


def delete_certification(db: Session, user_id: str, cert_id: str) -> None:
    record = (
        db.query(ProfessionalCertification)
        .filter(ProfessionalCertification.id == cert_id, ProfessionalCertification.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Certification record not found.")
    db.delete(record)
    db.commit()


# ---------------------------------------------------------------------------
# Skills CRUD (strictly self-reported)
# ---------------------------------------------------------------------------


def list_skills(db: Session, user_id: str) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalSkill)
        .filter(ProfessionalSkill.user_id == user_id)
        .order_by(ProfessionalSkill.skill_name.asc())
        .all()
    )
    assessment = get_verified_skills_from_assessment(db, user_id)
    return {
        "self_reported_skills": [serialize_skill(r) for r in rows],
        "verified_skills": assessment["verified_skills"],
        "assessment_module_available": assessment["assessment_module_available"],
        "verification_status": assessment["verification_status"],
        "status_message": assessment["status_message"],
    }


def create_skill(db: Session, user_id: str, payload: SkillCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    skill_key = _normalize_skill_key(payload.skill_name)
    record = ProfessionalSkill(
        user_id=user_id,
        skill_name=payload.skill_name.strip(),
        skill_key=skill_key,
        category=payload.category.strip() if payload.category else None,
        proficiency_level=payload.proficiency_level.value,
        years_experience=payload.years_experience,
        source="self_reported",
        is_verified=False,
    )
    db.add(record)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ProfessionalError(
            409,
            "CONFLICT",
            f"Skill '{payload.skill_name}' already exists in your self-reported skills.",
        )
    db.refresh(record)
    return serialize_skill(record)


def update_skill(db: Session, user_id: str, skill_id: str, payload: SkillUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalSkill)
        .filter(ProfessionalSkill.id == skill_id, ProfessionalSkill.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Skill record not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "skill_name" in updates and updates["skill_name"] is not None:
        record.skill_name = updates["skill_name"].strip()
        record.skill_key = _normalize_skill_key(updates["skill_name"])
    if "category" in updates:
        record.category = updates["category"].strip() if updates["category"] else None
    if "proficiency_level" in updates and updates["proficiency_level"] is not None:
        record.proficiency_level = updates["proficiency_level"].value
    if "years_experience" in updates:
        record.years_experience = updates["years_experience"]
    # Always preserve self-reported boundary
    record.source = "self_reported"
    record.is_verified = False
    record.updated_at = utc_now()
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ProfessionalError(409, "CONFLICT", "Another skill with this name already exists.")
    db.refresh(record)
    return serialize_skill(record)


def delete_skill(db: Session, user_id: str, skill_id: str) -> None:
    record = (
        db.query(ProfessionalSkill)
        .filter(ProfessionalSkill.id == skill_id, ProfessionalSkill.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Skill record not found.")
    db.delete(record)
    db.commit()


# ---------------------------------------------------------------------------
# Portfolio Projects CRUD
# ---------------------------------------------------------------------------


def list_projects(db: Session, user_id: str) -> list[dict[str, Any]]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalPortfolioProject)
        .filter(ProfessionalPortfolioProject.user_id == user_id)
        .order_by(
            ProfessionalPortfolioProject.completion_date.desc().nullslast(),
            ProfessionalPortfolioProject.created_at.desc(),
        )
        .all()
    )
    return [serialize_project(r) for r in rows]


def create_project(db: Session, user_id: str, payload: PortfolioProjectCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    record = ProfessionalPortfolioProject(user_id=user_id, **payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_project(record)


def update_project(db: Session, user_id: str, project_id: str, payload: PortfolioProjectUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalPortfolioProject)
        .filter(ProfessionalPortfolioProject.id == project_id, ProfessionalPortfolioProject.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Portfolio project not found.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(record, key, value)
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_project(record)


def delete_project(db: Session, user_id: str, project_id: str) -> None:
    record = (
        db.query(ProfessionalPortfolioProject)
        .filter(ProfessionalPortfolioProject.id == project_id, ProfessionalPortfolioProject.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Portfolio project not found.")
    db.delete(record)
    db.commit()


# ---------------------------------------------------------------------------
# Resume CRUD (external URL vs real validated upload)
# ---------------------------------------------------------------------------


def _clear_default_resumes(db: Session, user_id: str) -> None:
    db.query(ProfessionalResume).filter(
        ProfessionalResume.user_id == user_id,
        ProfessionalResume.is_default.is_(True),
    ).update({"is_default": False})


def list_resumes(db: Session, user_id: str) -> list[dict[str, Any]]:
    _ensure_user_exists(db, user_id)
    rows = (
        db.query(ProfessionalResume)
        .filter(ProfessionalResume.user_id == user_id)
        .order_by(ProfessionalResume.is_default.desc(), ProfessionalResume.uploaded_at.desc())
        .all()
    )
    return [serialize_resume(r) for r in rows]


def create_resume_link(db: Session, user_id: str, payload: ResumeLinkCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    has_existing = (
        db.query(func.count(ProfessionalResume.id)).filter(ProfessionalResume.user_id == user_id).scalar() or 0
    )
    make_default = payload.is_default or has_existing == 0
    if make_default:
        _clear_default_resumes(db, user_id)
    record = ProfessionalResume(
        user_id=user_id,
        title=payload.title.strip(),
        file_name=_safe_filename(payload.file_name),
        storage_type="external_url",
        file_url=payload.file_url,
        stored_file_path=None,
        mime_type=None,
        file_size_bytes=None,
        is_default=make_default,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_resume(record)


def create_resume_upload(db: Session, user_id: str, payload: ResumeUploadCreate) -> dict[str, Any]:
    _ensure_user_exists(db, user_id)
    safe_name = _safe_filename(payload.file_name)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_RESUME_EXTENSIONS:
        raise ProfessionalError(
            400,
            "BAD_REQUEST",
            "Unsupported resume file type.",
            f"Allowed extensions: {', '.join(sorted(ALLOWED_RESUME_EXTENSIONS.keys()))}.",
        )

    b64_data = payload.content_base64.strip()
    if "," in b64_data and b64_data.startswith("data:"):
        b64_data = b64_data.split(",", 1)[1]
    try:
        raw_bytes = base64.b64decode(b64_data, validate=True)
    except (binascii.Error, ValueError):
        raise ProfessionalError(400, "BAD_REQUEST", "Invalid base64 file content.")

    if len(raw_bytes) == 0:
        raise ProfessionalError(400, "BAD_REQUEST", "Uploaded resume file is empty.")
    if len(raw_bytes) > MAX_RESUME_SIZE_BYTES:
        raise ProfessionalError(
            400,
            "BAD_REQUEST",
            "Resume file exceeds maximum allowed size of 5 MB.",
        )

    expected_mime, magic_prefixes = ALLOWED_RESUME_EXTENSIONS[ext]
    if not any(raw_bytes.startswith(prefix) for prefix in magic_prefixes):
        raise ProfessionalError(
            400,
            "BAD_REQUEST",
            f"Uploaded file content does not match the declared {ext} format.",
        )

    RESUMES_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{ext}"
    dest = RESUMES_DIR / stored_name
    dest.write_bytes(raw_bytes)

    has_existing = (
        db.query(func.count(ProfessionalResume.id)).filter(ProfessionalResume.user_id == user_id).scalar() or 0
    )
    make_default = payload.is_default or has_existing == 0
    if make_default:
        _clear_default_resumes(db, user_id)

    record = ProfessionalResume(
        user_id=user_id,
        title=payload.title.strip(),
        file_name=safe_name,
        storage_type="uploaded_file",
        file_url=None,
        stored_file_path=stored_name,
        mime_type=expected_mime,
        file_size_bytes=len(raw_bytes),
        is_default=make_default,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_resume(record)


def update_resume(db: Session, user_id: str, resume_id: str, payload: ResumeUpdate) -> dict[str, Any]:
    record = (
        db.query(ProfessionalResume)
        .filter(ProfessionalResume.id == resume_id, ProfessionalResume.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Resume not found.")
    updates = payload.model_dump(exclude_unset=True)
    if "title" in updates and updates["title"] is not None:
        record.title = updates["title"].strip()
    if "file_name" in updates and updates["file_name"] is not None:
        record.file_name = _safe_filename(updates["file_name"])
    if "file_url" in updates and updates["file_url"] is not None:
        if record.storage_type != "external_url":
            raise ProfessionalError(
                400,
                "BAD_REQUEST",
                "Cannot assign an external URL to an uploaded file resume.",
            )
        record.file_url = updates["file_url"]
    if updates.get("is_default") is True:
        _clear_default_resumes(db, user_id)
        record.is_default = True
    elif updates.get("is_default") is False:
        record.is_default = False
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_resume(record)


def set_default_resume(db: Session, user_id: str, resume_id: str) -> dict[str, Any]:
    record = (
        db.query(ProfessionalResume)
        .filter(ProfessionalResume.id == resume_id, ProfessionalResume.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Resume not found.")
    _clear_default_resumes(db, user_id)
    record.is_default = True
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_resume(record)


def get_resume_file_for_download(db: Session, resume_id: str) -> tuple[Path, str, str]:
    record = db.query(ProfessionalResume).filter(ProfessionalResume.id == resume_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Resume not found.")
    if record.storage_type != "uploaded_file" or not record.stored_file_path:
        raise ProfessionalError(400, "BAD_REQUEST", "This resume is an external URL, not an uploaded file.")
    resolved = (RESUMES_DIR / record.stored_file_path).resolve()
    if not resolved.is_relative_to(RESUMES_DIR.resolve()) or not resolved.exists():
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Stored resume file was not found on disk.")
    return resolved, record.file_name, record.mime_type or "application/octet-stream"


def delete_resume(db: Session, user_id: str, resume_id: str) -> None:
    record = (
        db.query(ProfessionalResume)
        .filter(ProfessionalResume.id == resume_id, ProfessionalResume.user_id == user_id)
        .first()
    )
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Resume not found.")
    stored_path = record.stored_file_path if record.storage_type == "uploaded_file" else None
    was_default = bool(record.is_default)
    db.delete(record)
    db.commit()

    if stored_path:
        resolved = (RESUMES_DIR / stored_path).resolve()
        if resolved.is_relative_to(RESUMES_DIR.resolve()) and resolved.exists():
            resolved.unlink(missing_ok=True)

    if was_default:
        replacement = (
            db.query(ProfessionalResume)
            .filter(ProfessionalResume.user_id == user_id)
            .order_by(ProfessionalResume.uploaded_at.desc())
            .first()
        )
        if replacement:
            replacement.is_default = True
            db.commit()


# ---------------------------------------------------------------------------
# Browse Verified Students (honest integration — zero fabricated records)
# ---------------------------------------------------------------------------


def browse_students(
    db: Session,
    search: str | None = None,
    skill: str | None = None,
    education: str | None = None,
    verification_status: str | None = None,
    page: int = 1,
    page_size: int = 12,
) -> dict[str, Any]:
    candidates = db.query(User).filter(User.role == "candidate").order_by(User.full_name.asc()).all()
    results: list[dict[str, Any]] = []
    any_assessment_available = False

    search_q = (search or "").strip().lower()
    skill_q = (skill or "").strip().lower()
    edu_q = (education or "").strip().lower()
    ver_q = (verification_status or "").strip().lower()

    for user in candidates:
        profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user.user_id).first()
        if profile and not profile.is_public:
            continue

        display_name = profile.full_name if profile else user.full_name
        headline = profile.headline if profile else None
        self_skills = (
            db.query(ProfessionalSkill)
            .filter(ProfessionalSkill.user_id == user.user_id)
            .order_by(ProfessionalSkill.skill_name.asc())
            .all()
        )
        educations = (
            db.query(ProfessionalEducation)
            .filter(ProfessionalEducation.user_id == user.user_id)
            .order_by(ProfessionalEducation.start_year.desc())
            .all()
        )
        projects = (
            db.query(ProfessionalPortfolioProject)
            .filter(ProfessionalPortfolioProject.user_id == user.user_id)
            .order_by(ProfessionalPortfolioProject.created_at.desc())
            .all()
        )
        assessment = get_verified_skills_from_assessment(db, user.user_id)
        if assessment["assessment_module_available"]:
            any_assessment_available = True

        item_ver_status = (
            "verified" if len(assessment["verified_skills"]) > 0 else assessment["verification_status"]
        )

        # Filtering
        if search_q:
            haystack = " ".join(
                filter(
                    None,
                    [
                        display_name,
                        headline,
                        profile.location if profile else None,
                        user.email,
                    ],
                )
            ).lower()
            if search_q not in haystack:
                continue

        if skill_q:
            all_skill_names = [s.skill_name.lower() for s in self_skills] + [
                str(s.get("skill_name", "")).lower() for s in assessment["verified_skills"]
            ]
            if not any(skill_q in name for name in all_skill_names):
                continue

        if edu_q:
            edu_text = " ".join(
                f"{e.institution} {e.degree} {e.field_of_study or ''}" for e in educations
            ).lower()
            if edu_q not in edu_text:
                continue

        if ver_q and ver_q != "all":
            if ver_q == "verified" and len(assessment["verified_skills"]) == 0:
                continue
            if ver_q == "self_reported" and len(self_skills) == 0:
                continue
            if ver_q == "unavailable" and assessment["assessment_module_available"]:
                continue

        results.append(
            {
                "user_id": user.user_id,
                "full_name": display_name,
                "headline": headline,
                "location": profile.location if profile else None,
                "profile_photo_url": profile.profile_photo_url if profile else None,
                "has_profile": profile is not None,
                "self_reported_skills": [serialize_skill(s) for s in self_skills],
                "verified_skills": assessment["verified_skills"],
                "evidence_summaries": assessment["evidence_summaries"],
                "verification_status": item_ver_status,
                "verification_message": assessment["status_message"],
                "educations": [serialize_education(e) for e in educations],
                "portfolio_count": len(projects),
                "portfolio_preview": [serialize_project(p) for p in projects[:3]],
            }
        )

    paginated = _paginate(results, page, page_size)
    paginated["assessment_module_available"] = any_assessment_available
    paginated["notice"] = (
        None
        if any_assessment_available
        else (
            "Assessment module (Developer 1) has not published verified skill tables yet. "
            "Self-reported skills are clearly labeled as unverified and never fabricated as verified."
        )
    )
    return paginated


def get_student_detail(db: Session, student_id: str) -> dict[str, Any]:
    user = db.query(User).filter(User.user_id == student_id, User.role == "candidate").first()
    if not user:
        raise ProfessionalError(
            404,
            "RESOURCE_NOT_FOUND",
            "Student profile not found.",
            f"No candidate account exists for user_id {student_id}.",
        )
    return get_public_profile_bundle(db, student_id)


# ---------------------------------------------------------------------------
# Referrals (NO reward points!)
# ---------------------------------------------------------------------------


def create_referral(db: Session, professional_id: str, payload: ReferralCreate) -> dict[str, Any]:
    _ensure_user_exists(db, professional_id, "Professional")
    student = _ensure_user_exists(db, payload.student_id, "Student")
    if student.role != "candidate":
        raise ProfessionalError(400, "BAD_REQUEST", "Referrals can only target candidate accounts.")
    if professional_id == payload.student_id:
        raise ProfessionalError(400, "BAD_REQUEST", "You cannot refer yourself.")

    now_iso = _iso_utc(utc_now())
    record = ProfessionalReferral(
        professional_id=professional_id,
        student_id=payload.student_id,
        opportunity_id=payload.opportunity_id.strip() if payload.opportunity_id else None,
        opportunity_title=payload.opportunity_title.strip(),
        company_name=payload.company_name.strip() if payload.company_name else None,
        message=payload.message.strip(),
        status=ReferralStatus.SUBMITTED.value,
        status_history=[
            {
                "status": ReferralStatus.SUBMITTED.value,
                "changed_by": professional_id,
                "note": "Referral submitted.",
                "changed_at": now_iso,
            }
        ],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_referral(db, record)


def list_referrals(
    db: Session,
    acting_user: User,
    scope: str = "submitted",
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    query = db.query(ProfessionalReferral)
    if scope == "all" and acting_user.role in {"admin", "recruiter"}:
        pass
    elif scope == "received":
        query = query.filter(ProfessionalReferral.student_id == acting_user.user_id)
    else:
        query = query.filter(ProfessionalReferral.professional_id == acting_user.user_id)

    if status_filter and status_filter != "all":
        query = query.filter(ProfessionalReferral.status == status_filter)

    rows = query.order_by(ProfessionalReferral.created_at.desc()).all()
    items = [serialize_referral(db, r) for r in rows]
    return _paginate(items, page, page_size)


def update_referral_status(
    db: Session,
    acting_user: User,
    referral_id: str,
    payload: ReferralStatusUpdate,
) -> dict[str, Any]:
    record = db.query(ProfessionalReferral).filter(ProfessionalReferral.id == referral_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Referral not found.")

    # Authorization: referrer, recruiter, or admin may update status; referred student cannot.
    is_referrer = record.professional_id == acting_user.user_id
    is_privileged = acting_user.role in {"recruiter", "admin"}
    if not (is_referrer or is_privileged):
        raise ProfessionalError(
            403,
            "FORBIDDEN",
            "You are not authorized to update this referral's status.",
        )

    new_status = payload.status.value
    allowed_next = ALLOWED_REFERRAL_STATUS_TRANSITIONS.get(record.status, set())
    if new_status not in allowed_next:
        raise ProfessionalError(
            400,
            "BAD_REQUEST",
            f"Cannot transition referral status from '{record.status}' to '{new_status}'.",
        )

    record.status = new_status
    history = list(record.status_history or [])
    history.append(
        {
            "status": new_status,
            "changed_by": acting_user.user_id,
            "note": payload.note.strip() if payload.note else f"Status updated to {new_status}.",
            "changed_at": _iso_utc(utc_now()),
        }
    )
    record.status_history = history
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_referral(db, record)


# ---------------------------------------------------------------------------
# Mentorship workflow + atomic point awarding
# ---------------------------------------------------------------------------


def list_mentors(db: Session, search: str | None = None) -> list[dict[str, Any]]:
    query = (
        db.query(ProfessionalProfile, User)
        .join(User, User.user_id == ProfessionalProfile.user_id)
        .filter(
            ProfessionalProfile.available_for_mentoring.is_(True),
            ProfessionalProfile.is_public.is_(True),
        )
        .order_by(ProfessionalProfile.full_name.asc())
    )
    rows = query.all()
    q = (search or "").strip().lower()
    mentors = []
    for profile, user in rows:
        if q:
            haystack = " ".join(
                filter(
                    None,
                    [
                        profile.full_name,
                        profile.headline,
                        profile.company,
                        " ".join(profile.areas_of_expertise or []),
                    ],
                )
            ).lower()
            if q not in haystack:
                continue
        total_points = get_total_points(db, user.user_id)
        confirmed = (
            db.query(func.count(ProfessionalMentorship.id))
            .filter(
                ProfessionalMentorship.mentor_id == user.user_id,
                ProfessionalMentorship.student_confirmed_at.isnot(None),
            )
            .scalar()
            or 0
        )
        mentors.append(
            {
                "user_id": user.user_id,
                "full_name": profile.full_name,
                "headline": profile.headline,
                "current_designation": profile.current_designation,
                "company": profile.company,
                "location": profile.location,
                "profile_photo_url": profile.profile_photo_url,
                "areas_of_expertise": list(profile.areas_of_expertise or []),
                "years_of_experience": float(profile.years_of_experience or 0.0),
                "total_points": total_points,
                "confirmed_sessions": confirmed,
            }
        )
    return mentors


def create_mentorship_request(
    db: Session,
    student: User,
    payload: MentorshipRequestCreate,
) -> dict[str, Any]:
    mentor = _ensure_user_exists(db, payload.mentor_id, "Mentor")
    if mentor.user_id == student.user_id:
        raise ProfessionalError(400, "BAD_REQUEST", "You cannot request mentorship from yourself.")

    mentor_profile = (
        db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == mentor.user_id).first()
    )
    if not mentor_profile or not mentor_profile.available_for_mentoring:
        raise ProfessionalError(
            400,
            "BAD_REQUEST",
            "This professional is not currently marked as available for mentoring.",
        )

    record = ProfessionalMentorship(
        mentor_id=mentor.user_id,
        student_id=student.user_id,
        topic=payload.topic.strip(),
        message=payload.message.strip() if payload.message else None,
        status="Requested",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def list_mentorships(
    db: Session,
    acting_user: User,
    role_view: str = "all",
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    query = db.query(ProfessionalMentorship)
    if role_view == "mentor":
        query = query.filter(ProfessionalMentorship.mentor_id == acting_user.user_id)
    elif role_view == "student":
        query = query.filter(ProfessionalMentorship.student_id == acting_user.user_id)
    elif role_view == "admin" and acting_user.role == "admin":
        pass
    else:
        query = query.filter(
            or_(
                ProfessionalMentorship.mentor_id == acting_user.user_id,
                ProfessionalMentorship.student_id == acting_user.user_id,
            )
        )

    if status_filter and status_filter != "all":
        query = query.filter(ProfessionalMentorship.status == status_filter)

    rows = query.order_by(ProfessionalMentorship.updated_at.desc(), ProfessionalMentorship.created_at.desc()).all()
    return _paginate([serialize_mentorship(db, r) for r in rows], page, page_size)


def accept_mentorship(db: Session, mentor: User, mentorship_id: str) -> dict[str, Any]:
    record = db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == mentorship_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship request not found.")
    if record.mentor_id != mentor.user_id:
        raise ProfessionalError(403, "FORBIDDEN", "Only the requested mentor can accept this request.")
    if record.status != "Requested":
        raise ProfessionalError(400, "BAD_REQUEST", f"Cannot accept a request with status '{record.status}'.")
    record.status = "Accepted"
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def reject_mentorship(
    db: Session,
    mentor: User,
    mentorship_id: str,
    payload: MentorshipRejectRequest,
) -> dict[str, Any]:
    record = db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == mentorship_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship request not found.")
    if record.mentor_id != mentor.user_id:
        raise ProfessionalError(403, "FORBIDDEN", "Only the requested mentor can reject this request.")
    if record.status != "Requested":
        raise ProfessionalError(400, "BAD_REQUEST", f"Cannot reject a request with status '{record.status}'.")
    record.status = "Rejected"
    if payload.mentor_notes:
        record.mentor_notes = payload.mentor_notes.strip()
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def cancel_mentorship(db: Session, acting_user: User, mentorship_id: str) -> dict[str, Any]:
    record = db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == mentorship_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship request not found.")
    if acting_user.user_id not in {record.student_id, record.mentor_id}:
        raise ProfessionalError(403, "FORBIDDEN", "Only participants can cancel this mentorship.")
    if record.status not in {"Requested", "Accepted"}:
        raise ProfessionalError(400, "BAD_REQUEST", f"Cannot cancel a mentorship with status '{record.status}'.")
    record.status = "Cancelled"
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def schedule_mentorship(
    db: Session,
    mentor: User,
    mentorship_id: str,
    payload: MentorshipScheduleUpdate,
) -> dict[str, Any]:
    record = db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == mentorship_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship not found.")
    if record.mentor_id != mentor.user_id:
        raise ProfessionalError(403, "FORBIDDEN", "Only the mentor can schedule this session.")
    if record.status != "Accepted":
        raise ProfessionalError(400, "BAD_REQUEST", "Only Accepted mentorships can be scheduled.")
    scheduled = payload.scheduled_at
    if scheduled.tzinfo is None:
        scheduled = scheduled.replace(tzinfo=timezone.utc)
    record.scheduled_at = scheduled.astimezone(timezone.utc)
    record.session_link = payload.session_link
    if payload.mentor_notes is not None:
        record.mentor_notes = payload.mentor_notes.strip() or None
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def complete_mentorship_by_mentor(
    db: Session,
    mentor: User,
    mentorship_id: str,
    payload: MentorshipCompleteRequest,
) -> dict[str, Any]:
    """
    Mentor marks session completed.

    CRITICAL RULE: Zero points are awarded here. Student confirmation is mandatory.
    """
    record = db.query(ProfessionalMentorship).filter(ProfessionalMentorship.id == mentorship_id).first()
    if not record:
        raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship not found.")
    if record.mentor_id != mentor.user_id:
        raise ProfessionalError(403, "FORBIDDEN", "Only the mentor can mark this session completed.")
    if record.status != "Accepted":
        raise ProfessionalError(400, "BAD_REQUEST", "Only Accepted mentorships can be marked completed.")
    record.status = "Completed"
    record.mentor_completed_at = utc_now()
    if payload.mentor_notes is not None:
        record.mentor_notes = payload.mentor_notes.strip() or None
    record.updated_at = utc_now()
    db.commit()
    db.refresh(record)
    return serialize_mentorship(db, record)


def confirm_mentorship_by_student(
    db: Session,
    student: User,
    mentorship_id: str,
    payload: MentorshipConfirmRequest,
) -> dict[str, Any]:
    """
    Student confirms completed mentorship inside an atomic transaction.

    Awards 50 points ONLY if:
    1. Caller is the student on this mentorship.
    2. Mentor already marked the session Completed.
    3. Mentorship has not already been confirmed / credited.
    4. Student has fewer than 3 credited mentorship sessions in this UTC month.
    """
    now = utc_now()
    credit_month = now.strftime("%Y-%m")

    try:
        # Acquire SQLite write lock up front to serialize concurrent confirmations.
        if db.get_bind().dialect.name == "sqlite":
            db.rollback()
            db.execute(text("BEGIN IMMEDIATE"))

        record = (
            db.query(ProfessionalMentorship)
            .filter(ProfessionalMentorship.id == mentorship_id)
            .first()
        )
        if not record:
            db.rollback()
            raise ProfessionalError(404, "RESOURCE_NOT_FOUND", "Mentorship not found.")
        if record.student_id != student.user_id:
            db.rollback()
            raise ProfessionalError(
                403,
                "FORBIDDEN",
                "Only the student who requested this mentorship can confirm completion.",
            )
        if record.status != "Completed" or record.mentor_completed_at is None:
            db.rollback()
            raise ProfessionalError(
                400,
                "BAD_REQUEST",
                "The mentor must mark the session as Completed before student confirmation.",
            )
        if record.student_confirmed_at is not None:
            db.rollback()
            raise ProfessionalError(
                409,
                "CONFLICT",
                "This mentorship session has already been confirmed.",
            )

        existing_tx = (
            db.query(ProfessionalPointTransaction)
            .filter(ProfessionalPointTransaction.mentorship_id == record.id)
            .first()
        )
        if existing_tx:
            db.rollback()
            raise ProfessionalError(
                409,
                "CONFLICT",
                "Points have already been credited for this mentorship session.",
            )

        credited_this_month = (
            db.query(func.count(ProfessionalPointTransaction.id))
            .filter(
                ProfessionalPointTransaction.student_id == student.user_id,
                ProfessionalPointTransaction.credit_month == credit_month,
            )
            .scalar()
            or 0
        )

        record.student_confirmed_at = now
        if payload.student_feedback is not None:
            record.student_feedback = payload.student_feedback.strip() or None
        record.updated_at = now

        if credited_this_month < MAX_CREDITED_SESSIONS_PER_STUDENT_PER_MONTH:
            tx = ProfessionalPointTransaction(
                professional_id=record.mentor_id,
                mentorship_id=record.id,
                student_id=student.user_id,
                credit_month=credit_month,
                points=MENTORSHIP_REWARD_POINTS,
                reason=f"Confirmed mentorship session: {record.topic}",
                created_at=now,
            )
            db.add(tx)
            record.points_awarded = True
            record.points_skip_reason = None
        else:
            record.points_awarded = False
            record.points_skip_reason = (
                f"Monthly limit reached: student already has "
                f"{MAX_CREDITED_SESSIONS_PER_STUDENT_PER_MONTH} credited mentorship sessions in {credit_month}."
            )

        db.commit()
    except IntegrityError:
        db.rollback()
        raise ProfessionalError(
            409,
            "CONFLICT",
            "Duplicate mentorship credit prevented by database constraint.",
        )

    db.refresh(record)
    return serialize_mentorship(db, record)


# ---------------------------------------------------------------------------
# Points & Leaderboard
# ---------------------------------------------------------------------------


def get_total_points(db: Session, professional_id: str) -> int:
    total = (
        db.query(func.coalesce(func.sum(ProfessionalPointTransaction.points), 0))
        .filter(ProfessionalPointTransaction.professional_id == professional_id)
        .scalar()
    )
    return int(total or 0)


def get_points_summary(db: Session, professional_id: str, page: int = 1, page_size: int = 20) -> dict[str, Any]:
    _ensure_user_exists(db, professional_id, "Professional")
    total_points = get_total_points(db, professional_id)
    tx_rows = (
        db.query(ProfessionalPointTransaction)
        .filter(ProfessionalPointTransaction.professional_id == professional_id)
        .order_by(ProfessionalPointTransaction.created_at.desc())
        .all()
    )
    confirmed_sessions = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            ProfessionalMentorship.mentor_id == professional_id,
            ProfessionalMentorship.student_confirmed_at.isnot(None),
        )
        .scalar()
        or 0
    )
    credited_sessions = len(tx_rows)
    paginated = _paginate([serialize_point_tx(db, tx) for tx in tx_rows], page, page_size)
    return {
        "professional_id": professional_id,
        "total_points": total_points,
        "confirmed_mentorship_sessions": int(confirmed_sessions),
        "credited_sessions": credited_sessions,
        "rule": {
            "points_per_confirmed_mentorship": MENTORSHIP_REWARD_POINTS,
            "max_credited_sessions_per_student_per_month": MAX_CREDITED_SESSIONS_PER_STUDENT_PER_MONTH,
            "student_confirmation_required": True,
            "referral_points_enabled": False,
        },
        "transactions": paginated,
    }


def get_leaderboard(db: Session, page: int = 1, page_size: int = 20) -> dict[str, Any]:
    # Database-backed aggregation from confirmed mentorships & point transactions
    points_subq = (
        db.query(
            ProfessionalPointTransaction.professional_id.label("professional_id"),
            func.coalesce(func.sum(ProfessionalPointTransaction.points), 0).label("total_points"),
            func.count(ProfessionalPointTransaction.id).label("credited_sessions"),
        )
        .group_by(ProfessionalPointTransaction.professional_id)
        .subquery()
    )

    confirmed_subq = (
        db.query(
            ProfessionalMentorship.mentor_id.label("professional_id"),
            func.count(ProfessionalMentorship.id).label("confirmed_sessions"),
        )
        .filter(ProfessionalMentorship.student_confirmed_at.isnot(None))
        .group_by(ProfessionalMentorship.mentor_id)
        .subquery()
    )

    rows = (
        db.query(
            User.user_id,
            User.full_name,
            ProfessionalProfile.full_name.label("profile_full_name"),
            ProfessionalProfile.headline,
            ProfessionalProfile.current_designation,
            ProfessionalProfile.company,
            ProfessionalProfile.profile_photo_url,
            func.coalesce(points_subq.c.total_points, 0).label("total_points"),
            func.coalesce(points_subq.c.credited_sessions, 0).label("credited_sessions"),
            func.coalesce(confirmed_subq.c.confirmed_sessions, 0).label("confirmed_sessions"),
        )
        .outerjoin(ProfessionalProfile, ProfessionalProfile.user_id == User.user_id)
        .outerjoin(points_subq, points_subq.c.professional_id == User.user_id)
        .outerjoin(confirmed_subq, confirmed_subq.c.professional_id == User.user_id)
        # Exclude explicitly private profiles, while preserving users without a profile.
        .filter(
            or_(
                ProfessionalProfile.user_id.is_(None),
                ProfessionalProfile.is_public.is_(True),
            )
        )
        .filter(
            or_(
                func.coalesce(points_subq.c.total_points, 0) > 0,
                func.coalesce(confirmed_subq.c.confirmed_sessions, 0) > 0,
            )
        )
        .order_by(
            func.coalesce(points_subq.c.total_points, 0).desc(),
            func.coalesce(confirmed_subq.c.confirmed_sessions, 0).desc(),
            User.full_name.asc(),
        )
        .all()
    )

    entries: list[dict[str, Any]] = []
    for idx, row in enumerate(rows, start=1):
        display_name = row.profile_full_name or row.full_name
        entries.append(
            {
                "rank": idx,
                "professional_id": row.user_id,
                "full_name": display_name,
                "headline": row.headline,
                "current_designation": row.current_designation,
                "company": row.company,
                "profile_photo_url": row.profile_photo_url,
                "total_points": int(row.total_points or 0),
                "credited_sessions": int(row.credited_sessions or 0),
                "confirmed_mentorship_sessions": int(row.confirmed_sessions or 0),
                "profile_url": f"/api/v1/professional/profiles/{row.user_id}/public",
            }
        )

    return _paginate(entries, page, page_size)


# ---------------------------------------------------------------------------
# Dashboard Overview
# ---------------------------------------------------------------------------


def get_dashboard_summary(db: Session, user_id: str) -> dict[str, Any]:
    user = _ensure_user_exists(db, user_id)
    profile = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user_id).first()
    completion = calculate_profile_completion(db, user_id)
    total_points = get_total_points(db, user_id)

    pending_mentor_requests = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            ProfessionalMentorship.mentor_id == user_id,
            ProfessionalMentorship.status == "Requested",
        )
        .scalar()
        or 0
    )
    accepted_sessions = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            ProfessionalMentorship.mentor_id == user_id,
            ProfessionalMentorship.status == "Accepted",
        )
        .scalar()
        or 0
    )
    awaiting_confirmation = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            or_(
                ProfessionalMentorship.mentor_id == user_id,
                ProfessionalMentorship.student_id == user_id,
            ),
            ProfessionalMentorship.status == "Completed",
            ProfessionalMentorship.mentor_completed_at.isnot(None),
            ProfessionalMentorship.student_confirmed_at.is_(None),
        )
        .scalar()
        or 0
    )
    confirmed_mentor_sessions = (
        db.query(func.count(ProfessionalMentorship.id))
        .filter(
            ProfessionalMentorship.mentor_id == user_id,
            ProfessionalMentorship.student_confirmed_at.isnot(None),
        )
        .scalar()
        or 0
    )

    ref_submitted = (
        db.query(func.count(ProfessionalReferral.id))
        .filter(ProfessionalReferral.professional_id == user_id)
        .scalar()
        or 0
    )
    ref_reviewed = (
        db.query(func.count(ProfessionalReferral.id))
        .filter(
            ProfessionalReferral.professional_id == user_id,
            ProfessionalReferral.status == "Reviewed",
        )
        .scalar()
        or 0
    )
    ref_hired = (
        db.query(func.count(ProfessionalReferral.id))
        .filter(
            ProfessionalReferral.professional_id == user_id,
            ProfessionalReferral.status == "Verified Hire",
        )
        .scalar()
        or 0
    )

    # Recent activity feed assembled from real DB records
    activities: list[dict[str, Any]] = []
    for ref in (
        db.query(ProfessionalReferral)
        .filter(ProfessionalReferral.professional_id == user_id)
        .order_by(ProfessionalReferral.updated_at.desc())
        .limit(5)
        .all()
    ):
        activities.append(
            {
                "type": "referral",
                "title": f"Referral: {ref.opportunity_title}",
                "detail": f"Status: {ref.status}",
                "timestamp": _iso_utc(ref.updated_at),
            }
        )
    for m in (
        db.query(ProfessionalMentorship)
        .filter(
            or_(
                ProfessionalMentorship.mentor_id == user_id,
                ProfessionalMentorship.student_id == user_id,
            )
        )
        .order_by(ProfessionalMentorship.updated_at.desc())
        .limit(5)
        .all()
    ):
        activities.append(
            {
                "type": "mentorship",
                "title": f"Mentorship: {m.topic}",
                "detail": f"Status: {m.status}" + (" (Points awarded)" if m.points_awarded else ""),
                "timestamp": _iso_utc(m.updated_at),
            }
        )
    for tx in (
        db.query(ProfessionalPointTransaction)
        .filter(ProfessionalPointTransaction.professional_id == user_id)
        .order_by(ProfessionalPointTransaction.created_at.desc())
        .limit(5)
        .all()
    ):
        activities.append(
            {
                "type": "points",
                "title": f"+{tx.points} points awarded",
                "detail": tx.reason,
                "timestamp": _iso_utc(tx.created_at),
            }
        )
    activities.sort(key=lambda x: x["timestamp"] or "", reverse=True)

    return {
        "user": _user_brief(user, profile),
        "has_profile": profile is not None,
        "profile_summary": serialize_profile(db, profile, include_private_contact=True) if profile else None,
        "profile_completion": completion,
        "total_points": total_points,
        "mentorship_stats": {
            "pending_requests": int(pending_mentor_requests),
            "accepted_sessions": int(accepted_sessions),
            "awaiting_student_confirmation": int(awaiting_confirmation),
            "confirmed_sessions": int(confirmed_mentor_sessions),
        },
        "referral_stats": {
            "total": int(ref_submitted),
            "reviewed": int(ref_reviewed),
            "verified_hires": int(ref_hired),
        },
        "counts": {
            "experiences": int(
                db.query(func.count(ProfessionalExperience.id))
                .filter(ProfessionalExperience.user_id == user_id)
                .scalar()
                or 0
            ),
            "educations": int(
                db.query(func.count(ProfessionalEducation.id))
                .filter(ProfessionalEducation.user_id == user_id)
                .scalar()
                or 0
            ),
            "certifications": int(
                db.query(func.count(ProfessionalCertification.id))
                .filter(ProfessionalCertification.user_id == user_id)
                .scalar()
                or 0
            ),
            "self_reported_skills": int(
                db.query(func.count(ProfessionalSkill.id))
                .filter(ProfessionalSkill.user_id == user_id)
                .scalar()
                or 0
            ),
            "portfolio_projects": int(
                db.query(func.count(ProfessionalPortfolioProject.id))
                .filter(ProfessionalPortfolioProject.user_id == user_id)
                .scalar()
                or 0
            ),
            "resumes": int(
                db.query(func.count(ProfessionalResume.id))
                .filter(ProfessionalResume.user_id == user_id)
                .scalar()
                or 0
            ),
        },
        "recent_activities": activities[:10],
    }
