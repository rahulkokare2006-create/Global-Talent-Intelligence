"""
Pydantic request/response schemas for the Professional module (Developer 3).

Follows the shared `snake_case` and `APIResponse` conventions documented in
`docs/API_CONTRACTS.md`.
"""

from datetime import date, datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from backend.schemas import APIResponse  # noqa: F401


def _validate_optional_http_url(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
        raise ValueError("URL must start with http:// or https://")
    return cleaned


def _clean_string_list(values: list[str] | None) -> list[str]:
    if not values:
        return []
    seen: set[str] = set()
    cleaned: list[str] = []
    for item in values:
        text = str(item).strip()
        if not text:
            continue
        key = text.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(text)
    return cleaned


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------


class EmploymentType(str, Enum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    CONTRACT = "contract"
    INTERNSHIP = "internship"
    FREELANCE = "freelance"


class CertificationStatus(str, Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    REVOKED = "revoked"


class ProficiencyLevel(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    EXPERT = "expert"


class ReferralStatus(str, Enum):
    SUBMITTED = "Submitted"
    REVIEWED = "Reviewed"
    VERIFIED_HIRE = "Verified Hire"


class MentorshipStatus(str, Enum):
    REQUESTED = "Requested"
    ACCEPTED = "Accepted"
    REJECTED = "Rejected"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


# ---------------------------------------------------------------------------
# Profile schemas
# ---------------------------------------------------------------------------


class ProfileUpsert(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    headline: str | None = Field(default=None, max_length=255)
    profile_photo_url: str | None = Field(default=None, max_length=500)
    current_designation: str | None = Field(default=None, max_length=255)
    company: str | None = Field(default=None, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    years_of_experience: float | None = Field(default=0.0, ge=0.0, le=70.0)
    biography: str | None = Field(default=None, max_length=4000)
    areas_of_expertise: list[str] = Field(default_factory=list)
    linkedin_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    portfolio_url: str | None = Field(default=None, max_length=500)
    available_for_mentoring: bool = False
    contact_email: str | None = Field(default=None, max_length=255)
    contact_phone: str | None = Field(default=None, max_length=50)
    is_public: bool = True

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("full_name must contain at least 2 characters.")
        return cleaned

    @field_validator("profile_photo_url", "linkedin_url", "github_url", "portfolio_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("contact_email")
    @classmethod
    def check_email(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("contact_email must be a valid email address.")
        return cleaned

    @field_validator("areas_of_expertise")
    @classmethod
    def clean_expertise(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v)


class ProfilePatch(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    headline: str | None = Field(default=None, max_length=255)
    profile_photo_url: str | None = Field(default=None, max_length=500)
    current_designation: str | None = Field(default=None, max_length=255)
    company: str | None = Field(default=None, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    years_of_experience: float | None = Field(default=None, ge=0.0, le=70.0)
    biography: str | None = Field(default=None, max_length=4000)
    areas_of_expertise: list[str] | None = None
    linkedin_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    portfolio_url: str | None = Field(default=None, max_length=500)
    available_for_mentoring: bool | None = None
    contact_email: str | None = Field(default=None, max_length=255)
    contact_phone: str | None = Field(default=None, max_length=50)
    is_public: bool | None = None

    @field_validator("profile_photo_url", "linkedin_url", "github_url", "portfolio_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("contact_email")
    @classmethod
    def check_email(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("contact_email must be a valid email address.")
        return cleaned

    @field_validator("areas_of_expertise")
    @classmethod
    def clean_expertise(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        return _clean_string_list(v)


# ---------------------------------------------------------------------------
# Experience schemas
# ---------------------------------------------------------------------------


class ExperienceCreate(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=255)
    job_title: str = Field(..., min_length=1, max_length=255)
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    start_date: date
    end_date: date | None = None
    is_current: bool = False
    description: str | None = Field(default=None, max_length=3000)
    skills_used: list[str] = Field(default_factory=list)

    @field_validator("skills_used")
    @classmethod
    def clean_skills(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.is_current:
            self.end_date = None
        elif self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date cannot be earlier than start_date.")
        return self


class ExperienceUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=255)
    job_title: str | None = Field(default=None, min_length=1, max_length=255)
    employment_type: EmploymentType | None = None
    start_date: date | None = None
    end_date: date | None = None
    is_current: bool | None = None
    description: str | None = Field(default=None, max_length=3000)
    skills_used: list[str] | None = None

    @field_validator("skills_used")
    @classmethod
    def clean_skills(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        return _clean_string_list(v)


# ---------------------------------------------------------------------------
# Education schemas
# ---------------------------------------------------------------------------


class EducationCreate(BaseModel):
    institution: str = Field(..., min_length=1, max_length=255)
    degree: str = Field(..., min_length=1, max_length=255)
    field_of_study: str | None = Field(default=None, max_length=255)
    start_year: int = Field(..., ge=1950, le=2100)
    graduation_year: int | None = Field(default=None, ge=1950, le=2100)
    description: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def validate_years(self):
        if self.graduation_year is not None and self.graduation_year < self.start_year:
            raise ValueError("graduation_year cannot be earlier than start_year.")
        return self


class EducationUpdate(BaseModel):
    institution: str | None = Field(default=None, min_length=1, max_length=255)
    degree: str | None = Field(default=None, min_length=1, max_length=255)
    field_of_study: str | None = Field(default=None, max_length=255)
    start_year: int | None = Field(default=None, ge=1950, le=2100)
    graduation_year: int | None = Field(default=None, ge=1950, le=2100)
    description: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Certification schemas
# ---------------------------------------------------------------------------


class CertificationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    issuing_organization: str = Field(..., min_length=1, max_length=255)
    issue_date: date
    expiry_date: date | None = None
    credential_id: str | None = Field(default=None, max_length=255)
    credential_url: str | None = Field(default=None, max_length=500)
    status: CertificationStatus = CertificationStatus.ACTIVE
    skills: list[str] = Field(default_factory=list)

    @field_validator("credential_url")
    @classmethod
    def check_url(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.expiry_date and self.expiry_date < self.issue_date:
            raise ValueError("expiry_date cannot be earlier than issue_date.")
        return self


class CertificationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    issuing_organization: str | None = Field(default=None, min_length=1, max_length=255)
    issue_date: date | None = None
    expiry_date: date | None = None
    credential_id: str | None = Field(default=None, max_length=255)
    credential_url: str | None = Field(default=None, max_length=500)
    status: CertificationStatus | None = None
    skills: list[str] | None = None

    @field_validator("credential_url")
    @classmethod
    def check_url(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        return _clean_string_list(v)


# ---------------------------------------------------------------------------
# Skill schemas (strictly self-reported)
# ---------------------------------------------------------------------------


class SkillCreate(BaseModel):
    skill_name: str = Field(..., min_length=1, max_length=120)
    category: str | None = Field(default=None, max_length=100)
    proficiency_level: ProficiencyLevel = ProficiencyLevel.INTERMEDIATE
    years_experience: float | None = Field(default=None, ge=0.0, le=70.0)

    @field_validator("skill_name")
    @classmethod
    def clean_skill_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("skill_name cannot be empty.")
        return cleaned


class SkillUpdate(BaseModel):
    skill_name: str | None = Field(default=None, min_length=1, max_length=120)
    category: str | None = Field(default=None, max_length=100)
    proficiency_level: ProficiencyLevel | None = None
    years_experience: float | None = Field(default=None, ge=0.0, le=70.0)


# ---------------------------------------------------------------------------
# Portfolio schemas
# ---------------------------------------------------------------------------


class PortfolioProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=3000)
    technologies: list[str] = Field(default_factory=list)
    project_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, max_length=500)
    completion_date: date | None = None

    @field_validator("project_url", "github_url", "image_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("technologies")
    @classmethod
    def clean_tech(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v)


class PortfolioProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=3000)
    technologies: list[str] | None = None
    project_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, max_length=500)
    completion_date: date | None = None

    @field_validator("project_url", "github_url", "image_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)

    @field_validator("technologies")
    @classmethod
    def clean_tech(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        return _clean_string_list(v)


# ---------------------------------------------------------------------------
# Resume schemas (external URL vs real base64 file upload)
# ---------------------------------------------------------------------------


class ResumeLinkCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    file_name: str = Field(..., min_length=1, max_length=255)
    file_url: str = Field(..., min_length=1, max_length=500)
    is_default: bool = False

    @field_validator("file_url")
    @classmethod
    def check_url(cls, v: str) -> str:
        cleaned = _validate_optional_http_url(v)
        if not cleaned:
            raise ValueError("file_url must be a valid http:// or https:// URL.")
        return cleaned


class ResumeUploadCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    file_name: str = Field(..., min_length=1, max_length=255)
    mime_type: str | None = Field(default=None, max_length=120)
    content_base64: str = Field(..., min_length=1)
    is_default: bool = False


class ResumeUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    file_name: str | None = Field(default=None, min_length=1, max_length=255)
    file_url: str | None = Field(default=None, max_length=500)
    is_default: bool | None = None

    @field_validator("file_url")
    @classmethod
    def check_url(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)


# ---------------------------------------------------------------------------
# Referral schemas
# ---------------------------------------------------------------------------


class ReferralCreate(BaseModel):
    student_id: str = Field(..., min_length=36, max_length=36)
    opportunity_id: str | None = Field(default=None, max_length=100)
    opportunity_title: str = Field(..., min_length=2, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    message: str = Field(..., min_length=5, max_length=3000)


class ReferralStatusUpdate(BaseModel):
    status: ReferralStatus
    note: str | None = Field(default=None, max_length=1000)


# ---------------------------------------------------------------------------
# Mentorship schemas
# ---------------------------------------------------------------------------


class MentorshipRequestCreate(BaseModel):
    mentor_id: str = Field(..., min_length=36, max_length=36)
    topic: str = Field(..., min_length=3, max_length=255)
    message: str | None = Field(default=None, max_length=2000)


class MentorshipScheduleUpdate(BaseModel):
    scheduled_at: datetime
    session_link: str | None = Field(default=None, max_length=500)
    mentor_notes: str | None = Field(default=None, max_length=2000)

    @field_validator("session_link")
    @classmethod
    def check_url(cls, v: str | None) -> str | None:
        return _validate_optional_http_url(v)


class MentorshipCompleteRequest(BaseModel):
    mentor_notes: str | None = Field(default=None, max_length=2000)


class MentorshipConfirmRequest(BaseModel):
    student_feedback: str | None = Field(default=None, max_length=2000)


class MentorshipRejectRequest(BaseModel):
    mentor_notes: str | None = Field(default=None, max_length=2000)


# ---------------------------------------------------------------------------
# Generic response helper schema
# ---------------------------------------------------------------------------


class FlexibleDict(BaseModel):
    model_config = ConfigDict(extra="allow")
    data: dict[str, Any] = Field(default_factory=dict)
