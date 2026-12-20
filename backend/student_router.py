"""
Persistent Student Profile, Skills, External Platforms, and Evidence Items API.

Stores student profiles, certificates, courses, projects, and achievements in SQLite
and syncs claimed skills to Member 2's RankingMemberProfile so AI matching and ranking
operate on real user data.
"""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.auth import get_current_user, get_optional_user, require_roles
from backend.database import get_db
from backend.models import StudentEvidenceItem, StudentProfile, User
from backend.schemas import APIResponse, success_response
from ranking.models import RankingMemberProfile

router = APIRouter()


class StudentProfileUpdateRequest(BaseModel):
    full_name: str | None = None
    headline: str | None = None
    about: str | None = None
    location: str | None = None
    college: str | None = None
    degree: str | None = None
    graduation_year: str | None = None
    avatar_url: str | None = None
    resume_file_id: str | None = None
    education: list[dict] | None = None
    experience: list[dict] | None = None
    claimed_skills: list[dict] | None = None
    external_links: dict | None = None
    platform_profiles: dict | None = None


class EvidenceItemCreateRequest(BaseModel):
    item_type: str = Field(..., pattern="^(certificate|course|project|achievement)$")
    title: str = Field(..., min_length=2, max_length=255)
    issuer_or_org: str = ""
    category: str = "Technical"
    description: str = ""
    skills: list[str] = Field(default_factory=list)
    date_label: str = ""
    credential_id: str = ""
    external_url: str = ""
    demo_url: str = ""
    file_id: str | None = None


def _parse_json(raw: str | None, default):
    if not raw:
        return default
    try:
        return json.loads(raw)
    except Exception:
        return default


def _serialize_profile(user: User, prof: StudentProfile | None) -> dict:
    return {
        "user_id": user.user_id,
        "full_name": user.full_name,
        "email": user.email,
        "headline": prof.headline if prof else "Credentia Student",
        "about": prof.about if prof else "",
        "location": prof.location if prof else "India",
        "college": prof.college if prof else "",
        "degree": prof.degree if prof else "B.Tech Computer Science",
        "graduation_year": prof.graduation_year if prof else "2026",
        "avatar_url": prof.avatar_url if prof else "",
        "resume_file_id": prof.resume_file_id if prof else None,
        "education": _parse_json(prof.education_json if prof else "[]", []),
        "experience": _parse_json(prof.experience_json if prof else "[]", []),
        "claimed_skills": _parse_json(prof.claimed_skills_json if prof else "[]", []),
        "external_links": _parse_json(prof.external_links_json if prof else "{}", {}),
        "platform_profiles": _parse_json(prof.platform_profiles_json if prof else "{}", {}),
        "updated_at": prof.updated_at.isoformat() if prof and prof.updated_at else None,
    }


def _serialize_item(item: StudentEvidenceItem) -> dict:
    return {
        "item_id": item.item_id,
        "user_id": item.user_id,
        "item_type": item.item_type,
        "title": item.title,
        "issuer_or_org": item.issuer_or_org,
        "category": item.category,
        "description": item.description,
        "skills": _parse_json(item.skills_json, []),
        "date_label": item.date_label,
        "credential_id": item.credential_id,
        "external_url": item.external_url,
        "demo_url": item.demo_url,
        "file_id": item.file_id,
        "file_url": f"/api/v1/files/{item.file_id}" if item.file_id else "",
        "verification_status": item.verification_status,
        "points_awarded": item.points_awarded,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@router.get("/profile/{user_id}", response_model=APIResponse)
def get_student_profile(user_id: str, db: Session = Depends(get_db)):
    """Retrieve a student's persistent profile and evidence items."""
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found.")
    prof = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    items = (
        db.query(StudentEvidenceItem)
        .filter(StudentEvidenceItem.user_id == user_id)
        .order_by(StudentEvidenceItem.created_at.desc())
        .all()
    )
    data = _serialize_profile(user, prof)
    data["items"] = [_serialize_item(i) for i in items]
    return success_response(message="Student profile retrieved.", data=data)


@router.put("/profile", response_model=APIResponse)
def update_my_student_profile(
    payload: StudentProfileUpdateRequest,
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Create or update the authenticated student's profile and sync claimed skills."""
    prof = db.query(StudentProfile).filter(StudentProfile.user_id == user.user_id).first()
    if not prof:
        prof = StudentProfile(user_id=user.user_id)
        db.add(prof)

    if payload.full_name is not None and payload.full_name.strip():
        user.full_name = payload.full_name.strip()
    if payload.headline is not None:
        prof.headline = payload.headline.strip()
    if payload.about is not None:
        prof.about = payload.about.strip()
    if payload.location is not None:
        prof.location = payload.location.strip()
    if payload.college is not None:
        prof.college = payload.college.strip()
    if payload.degree is not None:
        prof.degree = payload.degree.strip()
    if payload.graduation_year is not None:
        prof.graduation_year = payload.graduation_year.strip()
    if payload.avatar_url is not None:
        prof.avatar_url = payload.avatar_url.strip()
    if payload.resume_file_id is not None:
        prof.resume_file_id = payload.resume_file_id or None
    if payload.education is not None:
        prof.education_json = json.dumps(payload.education)
    if payload.experience is not None:
        prof.experience_json = json.dumps(payload.experience)
    if payload.claimed_skills is not None:
        prof.claimed_skills_json = json.dumps(payload.claimed_skills)
        # Sync claimed skill names to Member 2's RankingMemberProfile
        rmp = db.query(RankingMemberProfile).filter(RankingMemberProfile.user_id == user.user_id).first()
        if rmp:
            names = [
                (s.get("name") or s.get("skill") or "").strip().lower()
                for s in payload.claimed_skills
                if isinstance(s, dict) and (s.get("name") or s.get("skill"))
            ]
            rmp.claimed_skills_json = json.dumps(names)
    if payload.external_links is not None:
        prof.external_links_json = json.dumps(payload.external_links)
    if payload.platform_profiles is not None:
        prof.platform_profiles_json = json.dumps(payload.platform_profiles)

    prof.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(prof)
    return success_response(message="Student profile updated.", data=_serialize_profile(user, prof))


@router.get("/items", response_model=APIResponse)
def list_student_items(
    item_type: str | None = Query(default=None),
    user_id: str | None = Query(default=None),
    viewer: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """List certificates, courses, projects, or achievements for a student."""
    target_uid = user_id or (viewer.user_id if viewer else None)
    if not target_uid:
        raise HTTPException(status_code=401, detail="Authentication or user_id required.")
    query = db.query(StudentEvidenceItem).filter(StudentEvidenceItem.user_id == target_uid)
    if item_type:
        query = query.filter(StudentEvidenceItem.item_type == item_type.strip().lower())
    rows = query.order_by(StudentEvidenceItem.created_at.desc()).all()
    return success_response(message="Student items retrieved.", data=[_serialize_item(r) for r in rows])


@router.post("/items", response_model=APIResponse, status_code=201)
def create_student_item(
    payload: EvidenceItemCreateRequest,
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Create a certificate, course, project, or achievement in SQLite."""
    item = StudentEvidenceItem(
        user_id=user.user_id,
        item_type=payload.item_type,
        title=payload.title.strip(),
        issuer_or_org=payload.issuer_or_org.strip(),
        category=payload.category.strip() or "Technical",
        description=payload.description.strip(),
        skills_json=json.dumps([s.strip() for s in payload.skills if s.strip()]),
        date_label=payload.date_label.strip(),
        credential_id=payload.credential_id.strip(),
        external_url=payload.external_url.strip(),
        demo_url=payload.demo_url.strip(),
        file_id=payload.file_id or None,
        verification_status="Pending Review",
        points_awarded=0.0,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return success_response(message="Evidence item saved.", data=_serialize_item(item))


@router.delete("/items/{item_id}", response_model=APIResponse)
def delete_student_item(
    item_id: str,
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Delete own student evidence item."""
    item = db.query(StudentEvidenceItem).filter(StudentEvidenceItem.item_id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
    if item.user_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the owner can delete this item.")
    db.delete(item)
    db.commit()
    return success_response(message="Item deleted.", data={"item_id": item_id})
