"""
Pydantic v2 request/response schemas for the Ranking module (Developer 2).

Follows ``docs/API_CONTRACTS.md`` conventions:
- ``snake_case`` keys
- Unified ``APIResponse`` envelope from ``backend.schemas``
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field

from backend.schemas import APIResponse  # noqa: F401


class PointEventCreate(BaseModel):
    """Create a points/evidence event (supports testing P1-P5 & anti-gaming caps)."""

    user_id: str = Field(..., min_length=1, max_length=36)
    event_type: str = Field(
        ...,
        description=(
            "project | certificate | course_check | growth_bonus | "
            "upload | referral | post | unverified_claim | git_log | "
            "experience_note | referral_hired | mentoring_session"
        ),
    )
    skill_name: str | None = None
    title: str = ""
    status: str = "Verified"
    confidence: str = "good"
    target_user_id: str | None = None
    source_ref: str | None = None
    event_date: str | None = None  # Defaults to today UTC YYYY-MM-DD


class JobRequirementInput(BaseModel):
    skill_name: str
    min_level: int = Field(default=1, ge=1, le=4)
    weight: float = Field(default=1.0, gt=0.0)


class MatchRequest(BaseModel):
    job_id: str | None = None
    title: str | None = None
    required_skills: list[JobRequirementInput] | None = None
    include_cohort_peers: bool = True


class ResumeRequest(BaseModel):
    user_id: str
    job_id: str | None = None


class RoadmapRequest(BaseModel):
    user_id: str | None = None
    job_id: str | None = None
    rejection_reason_codes: list[str] = Field(default_factory=list)
    language: str = "en"
    data_use: str = "low"
    weekly_hours: float = Field(default=6.0, ge=1.0, le=60.0)


class ProjectCheckRequest(BaseModel):
    source_code: str
    skill: str = "python"
    predictions: list[dict[str, Any]] | None = None
    explanation: str | None = None


class GitLogRequest(BaseModel):
    git_log_text: str


class ChallengeEvaluateRequest(BaseModel):
    challenge_id: str
    source_code: str
    user_id: str | None = None
    predicted_output: Any | None = None
    explanation: str | None = None


class AdaptiveStartRequest(BaseModel):
    user_id: str
    skill: str = "python"


class AdaptiveAnswerRequest(BaseModel):
    session: dict[str, Any]
    item_id: str
    selected_index: int = Field(..., ge=0)
    response_time_sec: float | None = Field(default=None, ge=0.0)
    pasted: bool = False
