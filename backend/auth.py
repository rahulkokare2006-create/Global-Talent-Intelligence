"""
Signed JWT authentication and Role-Based Access Control (RBAC) for Credentia.

Uses standard-library HMAC-SHA256 (HS256) JWT tokens with configurable
expiration and environment-based secrets, avoiding fragile third-party crypto
dependencies while remaining fully RFC 7519 compliant.
"""

import base64
import hashlib
import hmac
import json
import os
import time
from typing import Callable

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import User

JWT_SECRET = os.getenv("CREDENTIA_JWT_SECRET", "credentia-dev-jwt-secret-change-in-prod")
JWT_EXP_SECONDS = int(os.getenv("CREDENTIA_JWT_EXP_SECONDS", "86400"))
ALLOW_DEV_HEADER = os.getenv("CREDENTIA_ALLOW_DEV_HEADER", "true").lower() in ("1", "true", "yes")


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


def create_access_token(user_id: str, email: str, role: str, expires_in: int | None = None) -> str:
    """Create a signed HS256 JWT token for an authenticated user."""
    now = int(time.time())
    exp = now + (expires_in or JWT_EXP_SECONDS)
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload = _b64url_encode(
        json.dumps(
            {
                "sub": user_id,
                "email": email,
                "role": role,
                "iat": now,
                "exp": exp,
            },
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64url_encode(hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def decode_access_token(token: str) -> dict:
    """Verify signature and expiration of an HS256 JWT token."""
    try:
        parts = token.strip().split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token")
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = _b64url_encode(hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest())
        if not hmac.compare_digest(sig_b64, expected_sig):
            raise ValueError("Invalid token signature")
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        if not payload.get("sub"):
            raise ValueError("Missing subject")
        return payload
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Invalid token: {exc}") from exc


def get_optional_user(
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
) -> User | None:
    """Resolve the current user from Bearer JWT (preferred) or optional dev X-User-Id header."""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        try:
            claims = decode_access_token(token)
        except ValueError as exc:
            raise HTTPException(status_code=401, detail=str(exc))
        user = db.query(User).filter(User.user_id == claims["sub"]).first()
        if not user:
            raise HTTPException(status_code=401, detail="Authenticated user not found.")
        return user

    if ALLOW_DEV_HEADER and x_user_id and x_user_id.strip():
        return db.query(User).filter(User.user_id == x_user_id.strip()).first()

    return None


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    """Require an authenticated user for protected endpoints."""
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    """Enforce role-based access control on FastAPI routes."""
    normalized = {r.lower() for r in allowed_roles}

    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role.lower() not in normalized and user.role.lower() != "admin":
            raise HTTPException(
                status_code=403,
                detail=f"Role '{user.role}' is not authorized for this resource.",
            )
        return user

    return _checker
