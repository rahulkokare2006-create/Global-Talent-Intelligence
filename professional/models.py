"""
SQLAlchemy models for the Professional module (Developer 3).

All tables inherit from `backend.database.Base`, use the `professional_` prefix,
store UTC timestamps, and reference `users.user_id` (`String(36)` UUID v4).

Integrity guarantees enforced at the database level:
- `professional_skills` strictly represents self-reported skills only
  (`source = 'self_reported'` and `is_verified = 0`). Verified skills belong
  exclusively to Developer 1's `assessment/` module.
- `professional_point_transactions` enforces `points = 50` and a unique
  constraint on `mentorship_id` so duplicate rewards are impossible.
- `professional_referrals` and `professional_mentorships` enforce allowed
  workflow statuses and prevent self-mentorship.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)

from backend.database import Base


def utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    """Generate a lowercase hyphenated UUID v4 string."""
    return str(uuid.uuid4())


class ProfessionalProfile(Base):
    """Core professional profile tied 1-to-1 to `users.user_id`."""

    __tablename__ = "professional_profiles"

    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    )
    full_name = Column(String(255), nullable=False)
    headline = Column(String(255), nullable=True)
    profile_photo_url = Column(String(500), nullable=True)
    current_designation = Column(String(255), nullable=True)
    company = Column(String(255), nullable=True)
    location = Column(String(255), nullable=True)
    years_of_experience = Column(Float, nullable=True, default=0.0)
    biography = Column(Text, nullable=True)
    areas_of_expertise = Column(JSON, nullable=False, default=list)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    portfolio_url = Column(String(500), nullable=True)
    available_for_mentoring = Column(Boolean, nullable=False, default=False)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(50), nullable=True)
    is_public = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalExperience(Base):
    """Work experience entries for a user."""

    __tablename__ = "professional_experiences"

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_name = Column(String(255), nullable=False)
    job_title = Column(String(255), nullable=False)
    employment_type = Column(String(64), nullable=False, default="full_time")
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    is_current = Column(Boolean, nullable=False, default=False)
    description = Column(Text, nullable=True)
    skills_used = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalEducation(Base):
    """Education history entries for a user (excludes marks/GPA)."""

    __tablename__ = "professional_educations"

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    institution = Column(String(255), nullable=False)
    degree = Column(String(255), nullable=False)
    field_of_study = Column(String(255), nullable=True)
    start_year = Column(Integer, nullable=False)
    graduation_year = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalCertification(Base):
    """Professional certifications and credential links."""

    __tablename__ = "professional_certifications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('active', 'expired', 'revoked')",
            name="ck_professional_cert_status",
        ),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False)
    issuing_organization = Column(String(255), nullable=False)
    issue_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=True)
    credential_id = Column(String(255), nullable=True)
    credential_url = Column(String(500), nullable=True)
    status = Column(String(32), nullable=False, default="active")
    skills = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalSkill(Base):
    """
    Self-reported skills entered by a user.

    Strict boundary: this table can never mark a skill as assessment-verified.
    Assessment-verified skills are read dynamically from Developer 1's module
    when available.
    """

    __tablename__ = "professional_skills"
    __table_args__ = (
        UniqueConstraint("user_id", "skill_key", name="uq_professional_skill_user_key"),
        CheckConstraint("source = 'self_reported'", name="ck_professional_skill_source_self"),
        CheckConstraint("is_verified = 0", name="ck_professional_skill_unverified"),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_name = Column(String(120), nullable=False)
    skill_key = Column(String(120), nullable=False, index=True)
    category = Column(String(100), nullable=True)
    proficiency_level = Column(String(50), nullable=True, default="intermediate")
    years_experience = Column(Float, nullable=True)
    source = Column(String(32), nullable=False, default="self_reported")
    is_verified = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalPortfolioProject(Base):
    """Portfolio projects showcasing a user's practical work."""

    __tablename__ = "professional_portfolio_projects"

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    technologies = Column(JSON, nullable=False, default=list)
    project_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)
    completion_date = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalResume(Base):
    """
    Resume metadata for external links or actual uploaded files.

    `storage_type` clearly distinguishes `'external_url'` from `'uploaded_file'`.
    """

    __tablename__ = "professional_resumes"
    __table_args__ = (
        CheckConstraint(
            "storage_type IN ('external_url', 'uploaded_file')",
            name="ck_professional_resume_storage_type",
        ),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    storage_type = Column(String(32), nullable=False, default="external_url")
    file_url = Column(String(500), nullable=True)
    stored_file_path = Column(String(500), nullable=True)
    mime_type = Column(String(120), nullable=True)
    file_size_bytes = Column(Integer, nullable=True)
    is_default = Column(Boolean, nullable=False, default=False)
    uploaded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalReferral(Base):
    """Referrals submitted by professionals for students."""

    __tablename__ = "professional_referrals"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Submitted', 'Reviewed', 'Verified Hire')",
            name="ck_professional_referral_status",
        ),
        CheckConstraint(
            "professional_id != student_id",
            name="ck_professional_referral_distinct_users",
        ),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    professional_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    opportunity_id = Column(String(100), nullable=True)
    opportunity_title = Column(String(255), nullable=False)
    company_name = Column(String(255), nullable=True)
    message = Column(Text, nullable=False)
    status = Column(String(32), nullable=False, default="Submitted")
    status_history = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalMentorship(Base):
    """Mentorship request, scheduling, completion, and student confirmation record."""

    __tablename__ = "professional_mentorships"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Requested', 'Accepted', 'Rejected', 'Completed', 'Cancelled')",
            name="ck_professional_mentorship_status",
        ),
        CheckConstraint(
            "mentor_id != student_id",
            name="ck_professional_mentorship_distinct_users",
        ),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    mentor_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    topic = Column(String(255), nullable=False)
    message = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default="Requested")
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    session_link = Column(String(500), nullable=True)
    mentor_notes = Column(Text, nullable=True)
    mentor_completed_at = Column(DateTime(timezone=True), nullable=True)
    student_confirmed_at = Column(DateTime(timezone=True), nullable=True)
    student_feedback = Column(Text, nullable=True)
    points_awarded = Column(Boolean, nullable=False, default=False)
    points_skip_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class ProfessionalPointTransaction(Base):
    """
    Immutable point ledger for confirmed mentorship sessions.

    Rule: 50 points per eligible student-confirmed mentorship session, capped at
    3 credited sessions per student per UTC calendar month.
    """

    __tablename__ = "professional_point_transactions"
    __table_args__ = (
        UniqueConstraint("mentorship_id", name="uq_professional_points_mentorship"),
        CheckConstraint("points = 50", name="ck_professional_points_exact_50"),
    )

    id = Column(String(36), primary_key=True, default=new_uuid, index=True)
    professional_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    mentorship_id = Column(
        String(36),
        ForeignKey("professional_mentorships.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    credit_month = Column(String(7), nullable=False, index=True)  # YYYY-MM (UTC)
    points = Column(Integer, nullable=False, default=50)
    reason = Column(String(500), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
