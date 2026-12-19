"""
FastAPI router for the Assessment module (Developer 1).

Mounted at `/api/v1/assessment` in `backend/main.py`.
"""

from fastapi import APIRouter

from backend.schemas import APIResponse, success_response

router = APIRouter()


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Assessment module router is mounted and reachable."""
    return success_response(
        message="Assessment module ready for development.",
        data={
            "module": "assessment",
            "owner": "Developer 1",
            "prefix": "/api/v1/assessment",
        },
    )
