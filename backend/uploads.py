"""
Real file upload, storage, authorization, and download endpoints for Credentia.

Supports avatars, resumes, certificates, project images, and portfolio files.
"""

import os
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from backend.auth import get_current_user, get_optional_user
from backend.database import DATA_DIR, get_db
from backend.models import UploadedFile, User
from backend.schemas import APIResponse, success_response

router = APIRouter()

UPLOAD_DIR = Path(os.getenv("CREDENTIA_UPLOAD_DIR", str(DATA_DIR / "uploads")))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
S3_BUCKET = os.getenv("CREDENTIA_S3_BUCKET", "").strip()
S3_ENDPOINT = os.getenv("CREDENTIA_S3_ENDPOINT", "").strip() or None


def _get_s3_client():
    if not S3_BUCKET:
        return None
    import boto3

    return boto3.client("s3", endpoint_url=S3_ENDPOINT)

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".doc", ".docx", ".txt"}
ALLOWED_CATEGORIES = {"avatar", "resume", "certificate", "project_image", "portfolio", "general"}
MAX_UPLOAD_BYTES = int(os.getenv("CREDENTIA_MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))


def _safe_filename(original: str) -> tuple[str, str]:
    base = Path(original or "upload.bin").name
    ext = Path(base).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )
    clean_stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", Path(base).stem)[:60] or "file"
    stored = f"{uuid.uuid4().hex}_{clean_stem}{ext}"
    return base, stored


def _serialize_file(row: UploadedFile) -> dict:
    return {
        "file_id": row.file_id,
        "owner_user_id": row.owner_user_id,
        "category": row.category,
        "original_filename": row.original_filename,
        "content_type": row.content_type,
        "size_bytes": row.size_bytes,
        "is_public": row.is_public,
        "url": f"/api/v1/files/{row.file_id}",
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.post("/upload", response_model=APIResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    category: str = Form("general"),
    is_public: bool = Form(False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a file with type/size validation, safe filename generation, and DB metadata."""
    clean_category = category.strip().lower()
    if clean_category not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid category '{category}'.")

    original_name, stored_name = _safe_filename(file.filename or "document.pdf")
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.")

    s3 = _get_s3_client()
    if s3:
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=stored_name,
            Body=raw,
            ContentType=file.content_type or "application/octet-stream",
        )
    else:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        dest = UPLOAD_DIR / stored_name
        dest.write_bytes(raw)

    record = UploadedFile(
        owner_user_id=user.user_id,
        category=clean_category,
        original_filename=original_name,
        stored_filename=stored_name,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(raw),
        is_public=bool(is_public or clean_category in ("avatar", "project_image")),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return success_response(message="File uploaded successfully.", data=_serialize_file(record))


@router.get("/me", response_model=APIResponse)
def list_my_files(
    category: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List files uploaded by the current authenticated user."""
    query = db.query(UploadedFile).filter(UploadedFile.owner_user_id == user.user_id)
    if category:
        query = query.filter(UploadedFile.category == category.strip().lower())
    rows = query.order_by(UploadedFile.created_at.desc()).all()
    return success_response(message="Uploaded files retrieved.", data=[_serialize_file(r) for r in rows])


@router.get("/{file_id}")
def download_file(
    file_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Authorized file download endpoint."""
    record = db.query(UploadedFile).filter(UploadedFile.file_id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="File not found.")

    if not record.is_public:
        if not user:
            raise HTTPException(status_code=401, detail="Authentication required to access this file.")
        if user.user_id != record.owner_user_id and user.role not in ("recruiter", "professional", "admin"):
            raise HTTPException(status_code=403, detail="You do not have permission to access this file.")

    s3 = _get_s3_client()
    if s3:
        obj = s3.get_object(Bucket=S3_BUCKET, Key=record.stored_filename)
        return Response(
            content=obj["Body"].read(),
            media_type=record.content_type or "application/octet-stream",
            headers={"Content-Disposition": f'inline; filename="{record.original_filename}"'},
        )

    path = UPLOAD_DIR / record.stored_filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="Stored file missing on disk.")

    return FileResponse(
        path=str(path),
        media_type=record.content_type or "application/octet-stream",
        filename=record.original_filename,
    )


@router.delete("/{file_id}", response_model=APIResponse)
def delete_file(
    file_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete an uploaded file owned by the authenticated user."""
    record = db.query(UploadedFile).filter(UploadedFile.file_id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="File not found.")
    if record.owner_user_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the file owner can delete this file.")

    s3 = _get_s3_client()
    if s3:
        s3.delete_object(Bucket=S3_BUCKET, Key=record.stored_filename)
    else:
        path = UPLOAD_DIR / record.stored_filename
        if path.exists():
            path.unlink()
    db.delete(record)
    db.commit()
    return success_response(message="File deleted successfully.", data={"file_id": file_id})
