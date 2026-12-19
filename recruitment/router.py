"""
FastAPI router for the Recruitment module (Developer 4).

Mounted at `/api/v1/recruitment` in `backend/main.py`.
"""

from fastapi import APIRouter

from backend.schemas import APIResponse, success_response

router = APIRouter()


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Recruitment module router is mounted and reachable."""
    return success_response(
        message="Recruitment module ready for development.",
        data={
            "module": "recruitment",
            "owner": "Developer 4",
            "prefix": "/api/v1/recruitment",
        },
    )
