"""
FastAPI router for the Professional module (Developer 3).

Mounted at `/api/v1/professional` in `backend/main.py`.

Authentication & Authorization Note:
Shared JWT authentication is not implemented yet (see `docs/API_CONTRACTS.md`).
Mutating and private endpoints authenticate the acting user via the `X-User-Id`
header against the shared `users` table and enforce strict ownership and role
checks. Public read endpoints (public profiles, mentors, leaderboard, student
discovery) work without `X-User-Id`.
"""

from collections.abc import Callable
from typing import Any

from fastapi import APIRouter, Depends, Header, Query
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import User
from backend.schemas import APIResponse, error_response, success_response
from professional import service
from professional.models import ProfessionalProfile, ProfessionalResume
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
    ReferralStatusUpdate,
    ResumeLinkCreate,
    ResumeUpdate,
    ResumeUploadCreate,
    SkillCreate,
    SkillUpdate,
)

router = APIRouter()


def _handle_error(exc: service.ProfessionalError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=error_response(message=exc.message, code=exc.code, details=exc.details),
    )


def _run(fn: Callable[[], Any], message: str, status_code: int = 200):
    try:
        data = fn()
        payload = success_response(message=message, data=data)
        if status_code != 200:
            return JSONResponse(status_code=status_code, content=payload)
        return payload
    except service.ProfessionalError as exc:
        return _handle_error(exc)


def _get_acting_user_or_error(
    x_user_id: str | None,
    db: Session,
) -> tuple[User | None, JSONResponse | None]:
    if not x_user_id or not x_user_id.strip():
        return None, _handle_error(
            service.ProfessionalError(
                401,
                "UNAUTHORIZED",
                "Missing X-User-Id header.",
                "Provide a valid user_id in the X-User-Id header.",
            )
        )
    user = db.query(User).filter(User.user_id == x_user_id.strip()).first()
    if not user:
        return None, _handle_error(
            service.ProfessionalError(
                401,
                "UNAUTHORIZED",
                "Invalid X-User-Id header.",
                f"No platform user found for user_id {x_user_id.strip()}.",
            )
        )
    return user, None


def _require_owner_or_admin(acting_user: User, target_user_id: str) -> JSONResponse | None:
    if acting_user.user_id != target_user_id and acting_user.role != "admin":
        return _handle_error(
            service.ProfessionalError(
                403,
                "FORBIDDEN",
                "You are not authorized to modify another user's records.",
            )
        )
    return None


def _require_public_profile_or_owner(
    target_user_id: str,
    x_user_id: str | None,
    db: Session,
) -> JSONResponse | None:
    profile = (
        db.query(ProfessionalProfile)
        .filter(ProfessionalProfile.user_id == target_user_id)
        .first()
    )

    # Preserve anonymous access to public profiles.
    if profile is None or profile.is_public:
        return None

    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err

    if acting_user.user_id != target_user_id and acting_user.role != "admin":
        return _handle_error(
            service.ProfessionalError(
                403,
                "FORBIDDEN",
                "This profile is set to private.",
            )
        )
    return None


# ---------------------------------------------------------------------------
# Status & Dashboard
# ---------------------------------------------------------------------------


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Professional module router is mounted and reachable."""
    return success_response(
        message="Professional module is active.",
        data={
            "module": "professional",
            "owner": "Developer 3",
            "prefix": "/api/v1/professional",
            "auth_mode": "X-User-Id header (until shared JWT authentication is implemented)",
        },
    )


@router.get("/dashboard/{user_id}", response_model=APIResponse)
def get_dashboard(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    """Fetch dashboard metrics, completion percentage, mentorship/referral stats, and recent activities."""
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.get_dashboard_summary(db, user_id),
        "Dashboard summary retrieved successfully.",
    )


# ---------------------------------------------------------------------------
# Professional Profile
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}", response_model=APIResponse)
def get_profile(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    viewer_id = x_user_id.strip() if x_user_id else None
    return _run(
        lambda: service.get_profile(db, user_id, viewer_user_id=viewer_id),
        "Professional profile retrieved successfully.",
    )


@router.get("/profiles/{user_id}/public", response_model=APIResponse)
def get_public_profile(user_id: str, db: Session = Depends(get_db)):
    """Public profile bundle including experience, education, certs, skills, verified status, and portfolio."""
    return _run(
        lambda: service.get_public_profile_bundle(db, user_id),
        "Public professional profile retrieved successfully.",
    )


@router.put("/profiles/{user_id}", response_model=APIResponse)
def upsert_profile(
    user_id: str,
    payload: ProfileUpsert,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    """Create or replace a professional profile."""
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.upsert_profile(db, user_id, payload),
        "Professional profile saved successfully.",
    )


@router.patch("/profiles/{user_id}", response_model=APIResponse)
def patch_profile(
    user_id: str,
    payload: ProfilePatch,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    """Partially update an existing professional profile."""
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.patch_profile(db, user_id, payload),
        "Professional profile updated successfully.",
    )


# ---------------------------------------------------------------------------
# Work Experience
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/experiences", response_model=APIResponse)
def list_experiences(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    auth_err = _require_public_profile_or_owner(user_id, x_user_id, db)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_experiences(db, user_id),
        "Work experiences retrieved successfully.",
    )


@router.post("/profiles/{user_id}/experiences", response_model=APIResponse)
def create_experience(
    user_id: str,
    payload: ExperienceCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_experience(db, user_id, payload),
        "Work experience added successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/experiences/{exp_id}", response_model=APIResponse)
def update_experience(
    user_id: str,
    exp_id: str,
    payload: ExperienceUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_experience(db, user_id, exp_id, payload),
        "Work experience updated successfully.",
    )


@router.delete("/profiles/{user_id}/experiences/{exp_id}", response_model=APIResponse)
def delete_experience(
    user_id: str,
    exp_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_experience(db, user_id, exp_id),
        "Work experience deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Education
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/educations", response_model=APIResponse)
def list_educations(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    auth_err = _require_public_profile_or_owner(user_id, x_user_id, db)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_educations(db, user_id),
        "Education records retrieved successfully.",
    )


@router.post("/profiles/{user_id}/educations", response_model=APIResponse)
def create_education(
    user_id: str,
    payload: EducationCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_education(db, user_id, payload),
        "Education record added successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/educations/{edu_id}", response_model=APIResponse)
def update_education(
    user_id: str,
    edu_id: str,
    payload: EducationUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_education(db, user_id, edu_id, payload),
        "Education record updated successfully.",
    )


@router.delete("/profiles/{user_id}/educations/{edu_id}", response_model=APIResponse)
def delete_education(
    user_id: str,
    edu_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_education(db, user_id, edu_id),
        "Education record deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Certifications
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/certifications", response_model=APIResponse)
def list_certifications(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    auth_err = _require_public_profile_or_owner(user_id, x_user_id, db)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_certifications(db, user_id),
        "Certifications retrieved successfully.",
    )


@router.post("/profiles/{user_id}/certifications", response_model=APIResponse)
def create_certification(
    user_id: str,
    payload: CertificationCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_certification(db, user_id, payload),
        "Certification added successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/certifications/{cert_id}", response_model=APIResponse)
def update_certification(
    user_id: str,
    cert_id: str,
    payload: CertificationUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_certification(db, user_id, cert_id, payload),
        "Certification updated successfully.",
    )


@router.delete("/profiles/{user_id}/certifications/{cert_id}", response_model=APIResponse)
def delete_certification(
    user_id: str,
    cert_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_certification(db, user_id, cert_id),
        "Certification deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Skills (strictly self-reported + read-only verified integration)
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/skills", response_model=APIResponse)
def list_skills(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    auth_err = _require_public_profile_or_owner(user_id, x_user_id, db)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_skills(db, user_id),
        "Skills retrieved successfully.",
    )


@router.post("/profiles/{user_id}/skills", response_model=APIResponse)
def create_skill(
    user_id: str,
    payload: SkillCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_skill(db, user_id, payload),
        "Self-reported skill added successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/skills/{skill_id}", response_model=APIResponse)
def update_skill(
    user_id: str,
    skill_id: str,
    payload: SkillUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_skill(db, user_id, skill_id, payload),
        "Self-reported skill updated successfully.",
    )


@router.delete("/profiles/{user_id}/skills/{skill_id}", response_model=APIResponse)
def delete_skill(
    user_id: str,
    skill_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_skill(db, user_id, skill_id),
        "Self-reported skill deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Portfolio Projects
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/portfolio", response_model=APIResponse)
def list_portfolio(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    auth_err = _require_public_profile_or_owner(user_id, x_user_id, db)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_projects(db, user_id),
        "Portfolio projects retrieved successfully.",
    )


@router.post("/profiles/{user_id}/portfolio", response_model=APIResponse)
def create_portfolio(
    user_id: str,
    payload: PortfolioProjectCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_project(db, user_id, payload),
        "Portfolio project added successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/portfolio/{project_id}", response_model=APIResponse)
def update_portfolio(
    user_id: str,
    project_id: str,
    payload: PortfolioProjectUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_project(db, user_id, project_id, payload),
        "Portfolio project updated successfully.",
    )


@router.delete("/profiles/{user_id}/portfolio/{project_id}", response_model=APIResponse)
def delete_portfolio(
    user_id: str,
    project_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_project(db, user_id, project_id),
        "Portfolio project deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Resumes (external URL vs real validated file upload)
# ---------------------------------------------------------------------------


@router.get("/profiles/{user_id}/resumes", response_model=APIResponse)
def list_resumes(
    user_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.list_resumes(db, user_id),
        "Resumes retrieved successfully.",
    )


@router.post("/profiles/{user_id}/resumes/link", response_model=APIResponse)
def create_resume_link(
    user_id: str,
    payload: ResumeLinkCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_resume_link(db, user_id, payload),
        "External resume link saved successfully.",
        status_code=201,
    )


@router.post("/profiles/{user_id}/resumes/upload", response_model=APIResponse)
def upload_resume(
    user_id: str,
    payload: ResumeUploadCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.create_resume_upload(db, user_id, payload),
        "Resume file uploaded successfully.",
        status_code=201,
    )


@router.put("/profiles/{user_id}/resumes/{resume_id}", response_model=APIResponse)
def update_resume(
    user_id: str,
    resume_id: str,
    payload: ResumeUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.update_resume(db, user_id, resume_id, payload),
        "Resume metadata updated successfully.",
    )


@router.post("/profiles/{user_id}/resumes/{resume_id}/set-default", response_model=APIResponse)
def set_default_resume(
    user_id: str,
    resume_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.set_default_resume(db, user_id, resume_id),
        "Default resume updated successfully.",
    )


@router.get("/resumes/{resume_id}/download")
def download_resume(
    resume_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err

    record = (
        db.query(ProfessionalResume)
        .filter(ProfessionalResume.id == resume_id)
        .first()
    )
    if not record:
        return _handle_error(
            service.ProfessionalError(404, "RESOURCE_NOT_FOUND", "Resume not found.")
        )

    auth_err = _require_owner_or_admin(acting_user, record.user_id)
    if auth_err:
        return auth_err

    try:
        path, file_name, mime_type = service.get_resume_file_for_download(db, resume_id)
        return FileResponse(path=path, media_type=mime_type, filename=file_name)
    except service.ProfessionalError as exc:
        return _handle_error(exc)


@router.delete("/profiles/{user_id}/resumes/{resume_id}", response_model=APIResponse)
def delete_resume(
    user_id: str,
    resume_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    auth_err = _require_owner_or_admin(acting_user, user_id)
    if auth_err:
        return auth_err
    return _run(
        lambda: service.delete_resume(db, user_id, resume_id),
        "Resume deleted successfully.",
    )


# ---------------------------------------------------------------------------
# Student Discovery & Opportunities
# ---------------------------------------------------------------------------


@router.get("/students", response_model=APIResponse)
def browse_students(
    search: str | None = Query(default=None),
    skill: str | None = Query(default=None),
    education: str | None = Query(default=None),
    verification_status: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return _run(
        lambda: service.browse_students(
            db,
            search=search,
            skill=skill,
            education=education,
            verification_status=verification_status,
            page=page,
            page_size=page_size,
        ),
        "Students retrieved successfully.",
    )


@router.get("/students/{student_id}", response_model=APIResponse)
def get_student_detail(student_id: str, db: Session = Depends(get_db)):
    return _run(
        lambda: service.get_student_detail(db, student_id),
        "Student profile retrieved successfully.",
    )


@router.get("/opportunities", response_model=APIResponse)
def list_opportunities(db: Session = Depends(get_db)):
    return _run(
        lambda: service.list_opportunities_from_recruitment(db),
        "Opportunities check completed.",
    )


# ---------------------------------------------------------------------------
# Referrals
# ---------------------------------------------------------------------------


@router.get("/referrals", response_model=APIResponse)
def list_referrals(
    scope: str = Query(default="submitted", pattern="^(submitted|received|all)$"),
    status: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.list_referrals(
            db,
            acting_user=acting_user,
            scope=scope,
            status_filter=status,
            page=page,
            page_size=page_size,
        ),
        "Referrals retrieved successfully.",
    )


@router.post("/referrals", response_model=APIResponse)
def create_referral(
    payload: ReferralCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.create_referral(db, acting_user.user_id, payload),
        "Referral submitted successfully.",
        status_code=201,
    )


@router.patch("/referrals/{referral_id}/status", response_model=APIResponse)
def update_referral_status(
    referral_id: str,
    payload: ReferralStatusUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.update_referral_status(db, acting_user, referral_id, payload),
        "Referral status updated successfully.",
    )


# ---------------------------------------------------------------------------
# Mentorship
# ---------------------------------------------------------------------------


@router.get("/mentors", response_model=APIResponse)
def list_mentors(
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return _run(
        lambda: service.list_mentors(db, search=search),
        "Available mentors retrieved successfully.",
    )


@router.get("/mentorships", response_model=APIResponse)
def list_mentorships(
    role_view: str = Query(default="all", pattern="^(all|mentor|student|admin)$"),
    status: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.list_mentorships(
            db,
            acting_user=acting_user,
            role_view=role_view,
            status_filter=status,
            page=page,
            page_size=page_size,
        ),
        "Mentorships retrieved successfully.",
    )


@router.post("/mentorships", response_model=APIResponse)
def create_mentorship_request(
    payload: MentorshipRequestCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.create_mentorship_request(db, acting_user, payload),
        "Mentorship request submitted successfully.",
        status_code=201,
    )


@router.post("/mentorships/{mentorship_id}/accept", response_model=APIResponse)
def accept_mentorship(
    mentorship_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.accept_mentorship(db, acting_user, mentorship_id),
        "Mentorship request accepted.",
    )


@router.post("/mentorships/{mentorship_id}/reject", response_model=APIResponse)
def reject_mentorship(
    mentorship_id: str,
    payload: MentorshipRejectRequest,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.reject_mentorship(db, acting_user, mentorship_id, payload),
        "Mentorship request rejected.",
    )


@router.post("/mentorships/{mentorship_id}/cancel", response_model=APIResponse)
def cancel_mentorship(
    mentorship_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.cancel_mentorship(db, acting_user, mentorship_id),
        "Mentorship cancelled.",
    )


@router.post("/mentorships/{mentorship_id}/schedule", response_model=APIResponse)
def schedule_mentorship(
    mentorship_id: str,
    payload: MentorshipScheduleUpdate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.schedule_mentorship(db, acting_user, mentorship_id, payload),
        "Mentorship session scheduled successfully.",
    )


@router.post("/mentorships/{mentorship_id}/complete", response_model=APIResponse)
def complete_mentorship(
    mentorship_id: str,
    payload: MentorshipCompleteRequest,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.complete_mentorship_by_mentor(db, acting_user, mentorship_id, payload),
        "Mentorship marked as completed. Awaiting student confirmation before awarding points.",
    )


@router.post("/mentorships/{mentorship_id}/confirm", response_model=APIResponse)
def confirm_mentorship(
    mentorship_id: str,
    payload: MentorshipConfirmRequest,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
):
    acting_user, err = _get_acting_user_or_error(x_user_id, db)
    if err:
        return err
    return _run(
        lambda: service.confirm_mentorship_by_student(db, acting_user, mentorship_id, payload),
        "Mentorship confirmed by student.",
    )


# ---------------------------------------------------------------------------
# Points & Leaderboard
# ---------------------------------------------------------------------------


@router.get("/points/{professional_id}", response_model=APIResponse)
def get_points(
    professional_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return _run(
        lambda: service.get_points_summary(db, professional_id, page=page, page_size=page_size),
        "Professional points retrieved successfully.",
    )


@router.get("/leaderboard", response_model=APIResponse)
def get_leaderboard(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return _run(
        lambda: service.get_leaderboard(db, page=page, page_size=page_size),
        "Professional leaderboard retrieved successfully.",
    )
