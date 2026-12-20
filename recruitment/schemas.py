"""Pydantic schemas for the Recruitment module (Developer 4)."""

from pydantic import BaseModel, Field


class CompanyProfileUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    logo_url: str = ""
    industry: str = "Technology"
    location: str = "India"
    website: str = ""
    description: str = ""


class JobSkillReq(BaseModel):
    skill_name: str = Field(..., min_length=1, max_length=80)
    min_level: int = Field(2, ge=1, le=4)
    weight: float = Field(1.0, ge=0.1, le=5.0)


class JobCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=5)
    responsibilities: list[str] = Field(default_factory=list)
    required_skills: list[JobSkillReq | str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    min_experience_years: int = Field(0, ge=0, le=30)
    location: str = "Bengaluru, India"
    work_type: str = "Hybrid"
    salary_range: str = ""
    deadline: str = ""
    status: str = Field("published", pattern="^(draft|published|closed)$")


class JobUpdateRequest(BaseModel):
    title: str | None = None
    description: str | None = None
    responsibilities: list[str] | None = None
    required_skills: list[JobSkillReq | str] | None = None
    preferred_skills: list[str] | None = None
    min_experience_years: int | None = None
    location: str | None = None
    work_type: str | None = None
    salary_range: str | None = None
    deadline: str | None = None
    status: str | None = Field(default=None, pattern="^(draft|published|closed)$")


class JobApplyRequest(BaseModel):
    cover_note: str = ""


class ApplicationStatusUpdate(BaseModel):
    status: str = Field(
        ...,
        pattern="^(applied|shortlisted|interview_invited|hired|rejected)$",
    )
    recruiter_feedback: str = ""
    interview_datetime: str = ""
    interview_mode: str = "Video Call"
    interview_location_or_link: str = ""


class InterviewResponseRequest(BaseModel):
    action: str = Field(..., pattern="^(accept|decline)$")
    note: str = ""
