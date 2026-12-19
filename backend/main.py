"""
Central FastAPI application entry point for Global-Talent-Intelligence.

This file initializes the shared FastAPI instance, configures CORS for the
React + Vite frontend, initializes the shared SQLite database on startup,
and serves as the single mounting point for all four developer modules:
  - assessment   (/api/v1/assessment)
  - ranking      (/api/v1/ranking)
  - professional (/api/v1/professional)
  - recruitment  (/api/v1/recruitment)

Module routers are intentionally not implemented or mounted yet.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.database import DATABASE_PATH, init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize shared database infrastructure on application startup."""
    init_db()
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
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"])
def health_check() -> dict:
    """Verify API availability and shared SQLite database path configuration."""
    return {
        "success": True,
        "message": "Global Talent Intelligence API is running.",
        "data": {
            "status": "healthy",
            "database": DATABASE_PATH.name,
        },
        "error": None,
    }


# ---------------------------------------------------------------------------
# Module Router Registration (Uncomment as each module is developed)
# ---------------------------------------------------------------------------
# from assessment.router import router as assessment_router
# from ranking.router import router as ranking_router
# from professional.router import router as professional_router
# from recruitment.router import router as recruitment_router
#
# app.include_router(assessment_router, prefix="/api/v1/assessment", tags=["Assessment"])
# app.include_router(ranking_router, prefix="/api/v1/ranking", tags=["Ranking"])
# app.include_router(professional_router, prefix="/api/v1/professional", tags=["Professional"])
# app.include_router(recruitment_router, prefix="/api/v1/recruitment", tags=["Recruitment"])
