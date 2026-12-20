"""
SQLAlchemy models for the Recruitment module (Developer 4).

Stores company profiles, job openings, applications, shortlists,
interview invitations, candidate responses, and recruiter feedback.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint

from backend.database import Base


class CompanyProfile(Base):
    """Company profile owned by a recruiter user."""

    __tablename__ = "recruitment_companies"

    company_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    owner_user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    logo_url = Column(String(500), nullable=False, default="")
    industry = Column(String(120), nullable=False, default="Technology")
    location = Column(String(120), nullable=False, default="Bengaluru, India")
    website = Column(String(255), nullable=False, default="")
    description = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class JobOpening(Base):
    """Persistent job opening created and managed by a company recruiter."""

    __tablename__ = "recruitment_jobs"

    job_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    company_id = Column(String(36), ForeignKey("recruitment_companies.company_id", ondelete="CASCADE"), nullable=False, index=True)
    recruiter_user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    responsibilities_json = Column(Text, nullable=False, default="[]")
    required_skills_json = Column(Text, nullable=False, default="[]")
    preferred_skills_json = Column(Text, nullable=False, default="[]")
    min_experience_years = Column(Integer, nullable=False, default=0)
    location = Column(String(120), nullable=False, default="Bengaluru, India")
    work_type = Column(String(40), nullable=False, default="Hybrid")  # Remote | Hybrid | Onsite
    salary_range = Column(String(120), nullable=False, default="")
    deadline = Column(String(40), nullable=False, default="")
    status = Column(String(24), nullable=False, default="published")  # draft | published | closed
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class JobApplication(Base):
    """Candidate job application, AI match snapshot, shortlist, interview, and feedback."""

    __tablename__ = "recruitment_applications"
    __table_args__ = (UniqueConstraint("job_id", "candidate_user_id", name="uq_job_candidate_app"),)

    application_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    job_id = Column(String(36), ForeignKey("recruitment_jobs.job_id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(32), nullable=False, default="applied")
    # applied | shortlisted | interview_invited | interview_accepted | interview_declined | hired | rejected
    cover_note = Column(Text, nullable=False, default="")
    match_score = Column(Float, nullable=False, default=0.0)
    matched_skills_json = Column(Text, nullable=False, default="[]")
    missing_skills_json = Column(Text, nullable=False, default="[]")
    recruiter_feedback = Column(Text, nullable=False, default="")
    interview_datetime = Column(String(80), nullable=False, default="")
    interview_mode = Column(String(40), nullable=False, default="Video Call")
    interview_location_or_link = Column(String(255), nullable=False, default="")
    candidate_response_note = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
