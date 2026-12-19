"""
Shared Pydantic schemas and response helpers for Global-Talent-Intelligence.

All four modules must use these helpers/models so every endpoint returns the
unified API envelope documented in `docs/API_CONTRACTS.md`.
"""

from enum import Enum
from typing import Any

from pydantic import BaseModel


class UserRole(str, Enum):
    """Supported platform user roles."""

    CANDIDATE = "candidate"
    RECRUITER = "recruiter"
    ADMIN = "admin"


class ErrorDetail(BaseModel):
    """Standardized error payload inside APIResponse.error."""

    code: str
    details: str | None = None


class PaginationMeta(BaseModel):
    """Standardized pagination metadata for list responses."""

    page: int
    page_size: int
    total_items: int
    total_pages: int


class APIResponse(BaseModel):
    """Unified JSON response envelope used by all FastAPI endpoints."""

    success: bool
    message: str
    data: Any = None
    error: ErrorDetail | None = None


def success_response(message: str, data: Any = None) -> dict[str, Any]:
    """Build a standard success response envelope."""
    return {
        "success": True,
        "message": message,
        "data": data,
        "error": None,
    }


def error_response(message: str, code: str, details: str | None = None) -> dict[str, Any]:
    """Build a standard error response envelope."""
    return {
        "success": False,
        "message": message,
        "data": None,
        "error": {
            "code": code,
            "details": details,
        },
    }
