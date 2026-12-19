"""
FastAPI router for the Professional module (Developer 3).

Mounted at `/api/v1/professional` in `backend/main.py`.
"""

from fastapi import APIRouter

from backend.schemas import APIResponse, success_response

router = APIRouter()


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Professional module router is mounted and reachable."""
    return success_response(
        message="Professional module ready for development.",
        data={
            "module": "professional",
            "owner": "Developer 3",
            "prefix": "/api/v1/professional",
        },
    )
