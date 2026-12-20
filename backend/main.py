"""
Central FastAPI application entry point for Global-Talent-Intelligence.

This file initializes the shared FastAPI instance, configures CORS for the
React + Vite frontend, initializes the shared SQLite database on startup,
seeds deterministic test users, and mounts all four developer module routers:
  - assessment   (/api/v1/assessment)
  - ranking      (/api/v1/ranking)
  - professional (/api/v1/professional)
  - recruitment  (/api/v1/recruitment)
"""

import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

import assessment.models  # noqa: F401
import backend.models  # noqa: F401
import professional.models  # noqa: F401
import ranking.models  # noqa: F401
import recruitment.models  # noqa: F401
from assessment.router import router as assessment_router
from backend.auth import JWT_EXP_SECONDS, create_access_token, get_current_user
from backend.database import DATABASE_PATH, SessionLocal, get_db, init_db
from backend.models import StudentProfile, User, hash_password, seed_default_users, verify_password
from backend.schemas import APIResponse, error_response, success_response
from backend.seed import seed_all_demo_data
from backend.social import notifications_router, router as social_router
from backend.student_router import router as student_router
from backend.uploads import router as uploads_router
from professional.models import ProfessionalProfile
from professional.router import router as professional_router
from ranking.models import RankingMemberProfile
from ranking.router import router as ranking_router
from recruitment.models import CompanyProfile
from recruitment.router import router as recruitment_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize shared database tables and seed default test users & 3-role demo data on startup."""
    init_db()
    db = SessionLocal()
    try:
        seed_default_users(db)
        seed_all_demo_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Global Talent Intelligence API",
    description="Unified modular FastAPI backend connecting assessment, ranking, professional, recruitment, social, and file services.",
    version="1.0.0",
    lifespan=lifespan,
)

_default_cors = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174"
_cors_origins = [
    o.strip()
    for o in os.getenv("CREDENTIA_CORS_ORIGINS", _default_cors).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=APIResponse, tags=["System"])
def health_check() -> dict:
    """Verify API availability and shared SQLite database path configuration."""
    return success_response(
        message="Global Talent Intelligence API is running.",
        data={
            "status": "healthy",
            "database": DATABASE_PATH.name,
        },
    )


@app.get("/api/v1/users", response_model=APIResponse, tags=["System"])
def list_users(db: Session = Depends(get_db)) -> dict:
    """Return shared platform users for cross-module testing and user switching."""
    users = db.query(User).order_by(User.role.asc(), User.full_name.asc()).all()
    return success_response(
        message="Users retrieved successfully.",
        data=[
            {
                "user_id": u.user_id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
    )


class AuthRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=4, max_length=128)
    role: str = Field(..., description="student | professional | company | candidate | recruiter")
    headline: str = ""
    location: str = ""
    company: str = ""
    designation: str = ""
    industry: str = ""


class AuthLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


def _normalize_backend_role(raw_role: str) -> str:
    r = raw_role.strip().lower()
    if r in ("student", "candidate"):
        return "candidate"
    if r == "professional":
        return "professional"
    if r in ("company", "recruiter"):
        return "recruiter"
    return ""


def _to_ui_role(backend_role: str) -> str:
    if backend_role == "professional":
        return "Professional"
    if backend_role == "recruiter":
        return "Company"
    return "Student"


def _serialize_auth_user(user: User, include_token: bool = False) -> dict:
    data = {
        "user_id": user.user_id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "ui_role": _to_ui_role(user.role),
    }
    if include_token:
        data["access_token"] = create_access_token(user.user_id, user.email, user.role)
        data["token_type"] = "bearer"
        data["expires_in"] = JWT_EXP_SECONDS
    return data


@app.post("/api/v1/auth/register", response_model=APIResponse, status_code=201, tags=["Auth"])
def register_user(payload: AuthRegisterRequest, db: Session = Depends(get_db)):
    """Register a new Student, Professional, or Company account in SQLite."""
    backend_role = _normalize_backend_role(payload.role)
    if not backend_role:
        return JSONResponse(
            status_code=400,
            content=error_response(
                message="Invalid role selected.",
                code="BAD_REQUEST",
                details="Role must be Student, Professional, or Company.",
            ),
        )

    clean_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        return JSONResponse(
            status_code=409,
            content=error_response(
                message="An account with this email already exists.",
                code="CONFLICT",
                details=f"Email {clean_email} is already registered.",
            ),
        )

    user = User(
        email=clean_email,
        full_name=payload.full_name.strip(),
        role=backend_role,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    if backend_role == "professional":
        db.add(
            ProfessionalProfile(
                user_id=user.user_id,
                full_name=user.full_name,
                headline=payload.headline.strip() or f"{payload.designation or 'Industry Professional'} at {payload.company or 'Technology Org'}",
                current_designation=payload.designation.strip() or "Software Engineer",
                company=payload.company.strip() or "",
                location=payload.location.strip() or "India",
                available_for_mentoring=True,
                contact_email=user.email,
                is_public=True,
            )
        )
        db.add(
            RankingMemberProfile(
                user_id=user.user_id,
                alias=f"pro-{user.user_id[:6]}",
                board="professional",
                goal_role=payload.designation.strip() or "Senior Engineer",
                language="en",
                claimed_skills_json="[]",
            )
        )
    elif backend_role == "candidate":
        db.add(
            StudentProfile(
                user_id=user.user_id,
                headline=payload.headline.strip() or "Credentia Student",
                location=payload.location.strip() or "India",
            )
        )
        db.add(
            RankingMemberProfile(
                user_id=user.user_id,
                alias=f"stu-{user.user_id[:6]}",
                board="student",
                goal_role="Backend Engineer",
                language="en",
                claimed_skills_json="[]",
            )
        )
    elif backend_role == "recruiter":
        db.add(
            CompanyProfile(
                owner_user_id=user.user_id,
                name=payload.company.strip() or f"{user.full_name} Technologies",
                industry=payload.industry.strip() or "Technology",
                location=payload.location.strip() or "India",
                description="Verified employer hiring on Credentia.",
            )
        )

    db.commit()
    db.refresh(user)
    return JSONResponse(
        status_code=201,
        content=success_response(
            message=f"{_to_ui_role(backend_role)} account registered successfully.",
            data=_serialize_auth_user(user, include_token=True),
        ),
    )


@app.post("/api/v1/auth/login", response_model=APIResponse, tags=["Auth"])
def login_user(payload: AuthLoginRequest, db: Session = Depends(get_db)):
    """Authenticate a Student, Professional, or Company account against SQLite."""
    clean_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    if not user:
        return JSONResponse(
            status_code=401,
            content=error_response(
                message="Invalid email or password.",
                code="UNAUTHORIZED",
                details="No account found with that email.",
            ),
        )

    if user.password_hash:
        if not verify_password(payload.password, user.password_hash):
            return JSONResponse(
                status_code=401,
                content=error_response(
                    message="Invalid email or password.",
                    code="UNAUTHORIZED",
                    details="Incorrect password.",
                ),
            )
    elif not payload.password.strip():
        return JSONResponse(
            status_code=401,
            content=error_response(
                message="Password is required.",
                code="UNAUTHORIZED",
            ),
        )

    return success_response(
        message="Login successful.",
        data=_serialize_auth_user(user, include_token=True),
    )


@app.get("/api/v1/auth/me", response_model=APIResponse, tags=["Auth"])
def get_current_auth_user(user: User = Depends(get_current_user)):
    """Return the authenticated user from Bearer JWT (or dev X-User-Id header)."""
    return success_response(message="Authenticated user retrieved.", data=_serialize_auth_user(user))


app.include_router(uploads_router, prefix="/api/v1/files", tags=["Files"])
app.include_router(social_router, prefix="/api/v1/social", tags=["Social"])
app.include_router(notifications_router, prefix="/api/v1/notifications", tags=["Notifications"])
app.include_router(student_router, prefix="/api/v1/student", tags=["Student"])
app.include_router(assessment_router, prefix="/api/v1/assessment", tags=["Assessment"])
app.include_router(ranking_router, prefix="/api/v1/ranking", tags=["Ranking"])
app.include_router(professional_router, prefix="/api/v1/professional", tags=["Professional"])
app.include_router(recruitment_router, prefix="/api/v1/recruitment", tags=["Recruitment"])
