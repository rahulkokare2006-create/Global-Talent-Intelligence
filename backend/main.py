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

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import assessment.models  # noqa: F401
import backend.models  # noqa: F401
import professional.models  # noqa: F401
import ranking.models  # noqa: F401
import recruitment.models  # noqa: F401
from assessment.router import router as assessment_router
from backend.database import DATABASE_PATH, SessionLocal, get_db, init_db
from backend.models import User, seed_default_users
from backend.schemas import APIResponse, success_response
from professional.router import router as professional_router
from ranking.router import router as ranking_router
from recruitment.router import router as recruitment_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize shared database tables and seed default test users on startup."""
    init_db()
    db = SessionLocal()
    try:
        seed_default_users(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Global Talent Intelligence API",
    description="Unified modular FastAPI backend connecting assessment, ranking, professional, and recruitment modules.",
    version="0.1.0",
    lifespan=lifespan,
)

# Allow local React + Vite development server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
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


app.include_router(assessment_router, prefix="/api/v1/assessment", tags=["Assessment"])
app.include_router(ranking_router, prefix="/api/v1/ranking", tags=["Ranking"])
app.include_router(professional_router, prefix="/api/v1/professional", tags=["Professional"])
app.include_router(recruitment_router, prefix="/api/v1/recruitment", tags=["Recruitment"])
