"""
FastAPI router for the Ranking module (Developer 2).

Mounted at `/api/v1/ranking` in `backend/main.py`.
"""

from fastapi import APIRouter

from backend.schemas import APIResponse, success_response

router = APIRouter()


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Ranking module router is mounted and reachable."""
    return success_response(
        message="Ranking module ready for development.",
        data={
            "module": "ranking",
            "owner": "Developer 2",
            "prefix": "/api/v1/ranking",
        },
    )
