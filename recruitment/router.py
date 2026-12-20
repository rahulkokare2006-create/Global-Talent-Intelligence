"""
FastAPI router for the Recruitment module (Developer 4).

Mounted at `/api/v1/recruitment` in `backend/main.py`.
Uses Member 2's `ranking.matching.match_candidate_to_job` for blind AI candidate matching.
"""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.auth import get_current_user, get_optional_user, require_roles
from backend.database import get_db
from backend.models import Notification, StudentEvidenceItem, StudentProfile, User
from backend.schemas import APIResponse, success_response
from backend.social import create_notification
from ranking.matching import match_candidate_to_job
from ranking.models import RankingMemberProfile, RankingSkillLevel
from ranking.service import get_user_points_detail
from recruitment.models import CompanyProfile, JobApplication, JobOpening
from recruitment.schemas import (
    ApplicationStatusUpdate,
    CompanyProfileUpdate,
    InterviewResponseRequest,
    JobApplyRequest,
    JobCreateRequest,
    JobUpdateRequest,
)

router = APIRouter()


def _parse_json(raw: str | None, default):
    if not raw:
        return default
    try:
        return json.loads(raw)
    except Exception:
        return default


def _normalize_required_skills(raw_skills: list) -> list[dict]:
    normalized = []
    for item in raw_skills:
        if isinstance(item, str):
            name = item.strip().lower()
            if name:
                normalized.append({"skill_name": name, "min_level": 2, "weight": 1.0})
        elif isinstance(item, dict):
            name = str(item.get("skill_name") or item.get("skill") or "").strip().lower()
            if name:
                normalized.append(
                    {
                        "skill_name": name,
                        "min_level": max(1, min(4, int(item.get("min_level", 2)))),
                        "weight": max(0.1, float(item.get("weight", 1.0))),
                    }
                )
        else:
            name = item.skill_name.strip().lower()
            if name:
                normalized.append(
                    {
                        "skill_name": name,
                        "min_level": item.min_level,
                        "weight": item.weight,
                    }
                )
    return normalized


def _serialize_company(company: CompanyProfile) -> dict:
    return {
        "company_id": company.company_id,
        "owner_user_id": company.owner_user_id,
        "name": company.name,
        "logo_url": company.logo_url,
        "industry": company.industry,
        "location": company.location,
        "website": company.website,
        "description": company.description,
        "updated_at": company.updated_at.isoformat() if company.updated_at else None,
    }


def _serialize_job(job: JobOpening, company: CompanyProfile | None, applications_count: int = 0) -> dict:
    return {
        "job_id": job.job_id,
        "company_id": job.company_id,
        "company_name": company.name if company else "Credentia Partner",
        "company_logo_url": company.logo_url if company else "",
        "company_industry": company.industry if company else "Technology",
        "recruiter_user_id": job.recruiter_user_id,
        "title": job.title,
        "description": job.description,
        "responsibilities": _parse_json(job.responsibilities_json, []),
        "required_skills": _parse_json(job.required_skills_json, []),
        "preferred_skills": _parse_json(job.preferred_skills_json, []),
        "min_experience_years": job.min_experience_years,
        "location": job.location,
        "work_type": job.work_type,
        "salary_range": job.salary_range,
        "deadline": job.deadline,
        "status": job.status,
        "applications_count": applications_count,
        "created_at": job.created_at.isoformat() if job.created_at else None,
        "updated_at": job.updated_at.isoformat() if job.updated_at else None,
    }


def _build_candidate_for_matcher(db: Session, user_id: str) -> dict:
    rmp = db.query(RankingMemberProfile).filter(RankingMemberProfile.user_id == user_id).first()
    skills_rows = db.query(RankingSkillLevel).filter(RankingSkillLevel.user_id == user_id).all()
    return {
        "user_id": user_id,
        "alias": rmp.alias if rmp else f"cand-{user_id[:6]}",
        "claimed_skills": _parse_json(rmp.claimed_skills_json if rmp else "[]", []),
        "skills": [
            {
                "skill_name": s.skill_name,
                "level": s.level,
                "status": s.status,
                "confidence": s.confidence,
            }
            for s in skills_rows
        ],
    }


def _ensure_company_for_recruiter(db: Session, user: User) -> CompanyProfile:
    company = db.query(CompanyProfile).filter(CompanyProfile.owner_user_id == user.user_id).first()
    if not company:
        company = CompanyProfile(
            owner_user_id=user.user_id,
            name=f"{user.full_name.split(' ')[0]} Tech",
            industry="Technology",
            location="Bengaluru, India",
            description="Verified talent-first employer on Credentia.",
        )
        db.add(company)
        db.commit()
        db.refresh(company)
    return company


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Recruitment module router is mounted and reachable."""
    return success_response(
        message="Recruitment module is live with SQLite persistence and AI blind matching.",
        data={
            "module": "recruitment",
            "owner": "Developer 4",
            "prefix": "/api/v1/recruitment",
        },
    )


@router.get("/company/me", response_model=APIResponse)
def get_my_company(
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Retrieve or initialize the recruiter's company profile."""
    company = _ensure_company_for_recruiter(db, user)
    return success_response(message="Company profile retrieved.", data=_serialize_company(company))


@router.put("/company/me", response_model=APIResponse)
def update_my_company(
    payload: CompanyProfileUpdate,
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Update the recruiter's company profile."""
    company = _ensure_company_for_recruiter(db, user)
    company.name = payload.name.strip()
    company.logo_url = payload.logo_url.strip()
    company.industry = payload.industry.strip()
    company.location = payload.location.strip()
    company.website = payload.website.strip()
    company.description = payload.description.strip()
    company.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(company)
    return success_response(message="Company profile updated.", data=_serialize_company(company))


@router.get("/jobs", response_model=APIResponse)
def list_jobs(
    mine: bool = Query(default=False),
    q: str = Query(default=""),
    work_type: str = Query(default=""),
    viewer: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """List published jobs (or all jobs owned by the authenticated recruiter when mine=true)."""
    query = db.query(JobOpening)
    if mine:
        if not viewer or viewer.role not in ("recruiter", "admin"):
            raise HTTPException(status_code=403, detail="Recruiter access required.")
        query = query.filter(JobOpening.recruiter_user_id == viewer.user_id)
    else:
        query = query.filter(JobOpening.status == "published")

    if work_type:
        query = query.filter(JobOpening.work_type.ilike(work_type.strip()))
    if q.strip():
        pat = f"%{q.strip()}%"
        query = query.filter(JobOpening.title.ilike(pat) | JobOpening.description.ilike(pat))

    jobs = query.order_by(JobOpening.created_at.desc()).all()
    companies = {
        c.company_id: c
        for c in db.query(CompanyProfile).filter(CompanyProfile.company_id.in_([j.company_id for j in jobs])).all()
    } if jobs else {}

    out = []
    for job in jobs:
        app_count = db.query(JobApplication).filter(JobApplication.job_id == job.job_id).count()
        item = _serialize_job(job, companies.get(job.company_id), applications_count=app_count)
        if viewer and viewer.role == "candidate":
            cand = _build_candidate_for_matcher(db, viewer.user_id)
            match = match_candidate_to_job(
                candidate=cand,
                job={"required_skills": item["required_skills"]},
            )
            item["match_percentage"] = match["match_percentage"]
            item["matched_skills"] = match["matched_skills"]
            item["gap_skills"] = match["gap_skills"]
            my_app = (
                db.query(JobApplication)
                .filter(JobApplication.job_id == job.job_id, JobApplication.candidate_user_id == viewer.user_id)
                .first()
            )
            item["my_application_status"] = my_app.status if my_app else None
        out.append(item)

    return success_response(message="Jobs retrieved.", data=out)


@router.get("/jobs/{job_id}", response_model=APIResponse)
def get_job_detail(
    job_id: str,
    viewer: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Get details for a specific job opening, including candidate skill match if logged in as student."""
    job = db.query(JobOpening).filter(JobOpening.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job opening not found.")
    company = db.query(CompanyProfile).filter(CompanyProfile.company_id == job.company_id).first()
    app_count = db.query(JobApplication).filter(JobApplication.job_id == job.job_id).count()
    item = _serialize_job(job, company, applications_count=app_count)
    if viewer and viewer.role == "candidate":
        cand = _build_candidate_for_matcher(db, viewer.user_id)
        match = match_candidate_to_job(candidate=cand, job={"required_skills": item["required_skills"]})
        item["match_percentage"] = match["match_percentage"]
        item["matched_skills"] = match["matched_skills"]
        item["gap_skills"] = match["gap_skills"]
        my_app = (
            db.query(JobApplication)
            .filter(JobApplication.job_id == job.job_id, JobApplication.candidate_user_id == viewer.user_id)
            .first()
        )
        item["my_application_status"] = my_app.status if my_app else None
    return success_response(message="Job detail retrieved.", data=item)


@router.post("/jobs", response_model=APIResponse, status_code=201)
def create_job(
    payload: JobCreateRequest,
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Create a new job opening owned by the authenticated recruiter."""
    company = _ensure_company_for_recruiter(db, user)
    req_skills = _normalize_required_skills(payload.required_skills)
    job = JobOpening(
        company_id=company.company_id,
        recruiter_user_id=user.user_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        responsibilities_json=json.dumps([r.strip() for r in payload.responsibilities if r.strip()]),
        required_skills_json=json.dumps(req_skills),
        preferred_skills_json=json.dumps([p.strip() for p in payload.preferred_skills if p.strip()]),
        min_experience_years=payload.min_experience_years,
        location=payload.location.strip(),
        work_type=payload.work_type.strip(),
        salary_range=payload.salary_range.strip(),
        deadline=payload.deadline.strip(),
        status=payload.status,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return success_response(message="Job opening created.", data=_serialize_job(job, company, 0))


@router.put("/jobs/{job_id}", response_model=APIResponse)
def update_job(
    job_id: str,
    payload: JobUpdateRequest,
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Edit, publish, or close an existing job opening."""
    job = db.query(JobOpening).filter(JobOpening.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job opening not found.")
    if job.recruiter_user_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the owning recruiter can update this job.")

    if payload.title is not None:
        job.title = payload.title.strip()
    if payload.description is not None:
        job.description = payload.description.strip()
    if payload.responsibilities is not None:
        job.responsibilities_json = json.dumps([r.strip() for r in payload.responsibilities if r.strip()])
    if payload.required_skills is not None:
        job.required_skills_json = json.dumps(_normalize_required_skills(payload.required_skills))
    if payload.preferred_skills is not None:
        job.preferred_skills_json = json.dumps([p.strip() for p in payload.preferred_skills if p.strip()])
    if payload.min_experience_years is not None:
        job.min_experience_years = payload.min_experience_years
    if payload.location is not None:
        job.location = payload.location.strip()
    if payload.work_type is not None:
        job.work_type = payload.work_type.strip()
    if payload.salary_range is not None:
        job.salary_range = payload.salary_range.strip()
    if payload.deadline is not None:
        job.deadline = payload.deadline.strip()
    if payload.status is not None:
        job.status = payload.status
    job.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(job)
    company = db.query(CompanyProfile).filter(CompanyProfile.company_id == job.company_id).first()
    app_count = db.query(JobApplication).filter(JobApplication.job_id == job.job_id).count()
    return success_response(message="Job opening updated.", data=_serialize_job(job, company, app_count))


@router.delete("/jobs/{job_id}", response_model=APIResponse)
def delete_job(
    job_id: str,
    force: bool = Query(default=False),
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Delete a job opening with safeguard against active applications."""
    job = db.query(JobOpening).filter(JobOpening.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job opening not found.")
    if job.recruiter_user_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the owning recruiter can delete this job.")

    active_apps = (
        db.query(JobApplication)
        .filter(JobApplication.job_id == job_id, JobApplication.status.notin_(["rejected"]))
        .count()
    )
    if active_apps > 0 and not force:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot delete job with {active_apps} active application(s). Close the job instead or pass force=true.",
        )

    db.delete(job)
    db.commit()
    return success_response(message="Job opening deleted.", data={"job_id": job_id})


@router.post("/jobs/{job_id}/apply", response_model=APIResponse, status_code=201)
def apply_to_job(
    job_id: str,
    payload: JobApplyRequest,
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Student applies to a published job; AI computes match score & recruiter is notified."""
    job = db.query(JobOpening).filter(JobOpening.job_id == job_id).first()
    if not job or job.status != "published":
        raise HTTPException(status_code=404, detail="Published job opening not found.")

    existing = (
        db.query(JobApplication)
        .filter(JobApplication.job_id == job_id, JobApplication.candidate_user_id == user.user_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="You have already applied to this job.")

    cand = _build_candidate_for_matcher(db, user.user_id)
    req_skills = _parse_json(job.required_skills_json, [])
    match = match_candidate_to_job(candidate=cand, job={"required_skills": req_skills})

    app_row = JobApplication(
        job_id=job_id,
        candidate_user_id=user.user_id,
        status="applied",
        cover_note=payload.cover_note.strip(),
        match_score=float(match.get("match_percentage", 0.0)),
        matched_skills_json=json.dumps(match.get("matched_skills", [])),
        missing_skills_json=json.dumps(match.get("gap_skills", [])),
    )
    db.add(app_row)
    create_notification(
        db,
        user_id=job.recruiter_user_id,
        actor_id=user.user_id,
        kind="job_application",
        title="New blind candidate application",
        message=f"Candidate {cand['alias']} applied for {job.title} ({app_row.match_score}% verified skill match).",
        link="/company",
    )
    db.commit()
    db.refresh(app_row)
    return success_response(
        message="Application submitted.",
        data={
            "application_id": app_row.application_id,
            "job_id": job_id,
            "status": app_row.status,
            "match_score": app_row.match_score,
        },
    )


@router.get("/jobs/{job_id}/candidates", response_model=APIResponse)
def get_matched_candidates_for_job(
    job_id: str,
    blind: bool = Query(default=True),
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Rank all candidate users for a job using Member 2's blind AI matching engine."""
    job = db.query(JobOpening).filter(JobOpening.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    req_skills = _parse_json(job.required_skills_json, [])

    candidates = db.query(User).filter(User.role == "candidate").all()
    results = []
    for c in candidates:
        cand_data = _build_candidate_for_matcher(db, c.user_id)
        match = match_candidate_to_job(candidate=cand_data, job={"required_skills": req_skills})
        detail = get_user_points_detail(db, c.user_id)
        pts = float(detail.get("total_points", 0.0)) if detail else 0.0
        evidence_count = db.query(StudentEvidenceItem).filter(StudentEvidenceItem.user_id == c.user_id).count()
        app_row = (
            db.query(JobApplication)
            .filter(JobApplication.job_id == job_id, JobApplication.candidate_user_id == c.user_id)
            .first()
        )
        entry = {
            **match,
            "total_points": round(pts, 1),
            "evidence_count": evidence_count,
            "application_id": app_row.application_id if app_row else None,
            "application_status": app_row.status if app_row else None,
        }
        if not blind:
            entry["full_name"] = c.full_name
            entry["email"] = c.email
        results.append(entry)

    results.sort(key=lambda r: (-r["match_percentage"], -r["total_points"]))
    return success_response(
        message="AI candidate matches computed.",
        data={"job_id": job_id, "blind_mode": blind, "candidates": results},
    )


@router.get("/applications/me", response_model=APIResponse)
def list_my_applications(
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Student views their job applications, interview invitations, and recruiter feedback."""
    apps = (
        db.query(JobApplication)
        .filter(JobApplication.candidate_user_id == user.user_id)
        .order_by(JobApplication.created_at.desc())
        .all()
    )
    job_ids = [a.job_id for a in apps]
    jobs = {j.job_id: j for j in db.query(JobOpening).filter(JobOpening.job_id.in_(job_ids)).all()} if job_ids else {}
    comp_ids = [j.company_id for j in jobs.values()]
    companies = (
        {c.company_id: c for c in db.query(CompanyProfile).filter(CompanyProfile.company_id.in_(comp_ids)).all()}
        if comp_ids
        else {}
    )

    data = []
    for a in apps:
        j = jobs.get(a.job_id)
        comp = companies.get(j.company_id) if j else None
        data.append(
            {
                "application_id": a.application_id,
                "job_id": a.job_id,
                "job_title": j.title if j else "Job Opening",
                "company_name": comp.name if comp else "Company",
                "location": j.location if j else "",
                "status": a.status,
                "match_score": a.match_score,
                "matched_skills": _parse_json(a.matched_skills_json, []),
                "missing_skills": _parse_json(a.missing_skills_json, []),
                "recruiter_feedback": a.recruiter_feedback,
                "interview_datetime": a.interview_datetime,
                "interview_mode": a.interview_mode,
                "interview_location_or_link": a.interview_location_or_link,
                "candidate_response_note": a.candidate_response_note,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
        )
    return success_response(message="Your applications retrieved.", data=data)


@router.get("/applications", response_model=APIResponse)
def list_recruiter_applications(
    job_id: str | None = Query(default=None),
    blind: bool = Query(default=True),
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Recruiter views applications across their company's job openings."""
    jobs = db.query(JobOpening).filter(JobOpening.recruiter_user_id == user.user_id).all()
    job_map = {j.job_id: j for j in jobs}
    if not job_map:
        return success_response(message="No applications yet.", data=[])

    query = db.query(JobApplication).filter(JobApplication.job_id.in_(list(job_map.keys())))
    if job_id:
        query = query.filter(JobApplication.job_id == job_id)
    apps = query.order_by(JobApplication.created_at.desc()).all()

    out = []
    for a in apps:
        j = job_map.get(a.job_id)
        cand = db.query(User).filter(User.user_id == a.candidate_user_id).first()
        rmp = db.query(RankingMemberProfile).filter(RankingMemberProfile.user_id == a.candidate_user_id).first()
        detail = get_user_points_detail(db, a.candidate_user_id)
        pts = float(detail.get("total_points", 0.0)) if detail else 0.0
        evidence_items = (
            db.query(StudentEvidenceItem)
            .filter(StudentEvidenceItem.user_id == a.candidate_user_id)
            .all()
        )
        revealed = (not blind) or a.status in ("shortlisted", "interview_invited", "interview_accepted", "hired")
        out.append(
            {
                "application_id": a.application_id,
                "job_id": a.job_id,
                "job_title": j.title if j else "",
                "candidate_user_id": a.candidate_user_id,
                "candidate_alias": rmp.alias if rmp else f"cand-{a.candidate_user_id[:6]}",
                "candidate_name": cand.full_name if (cand and revealed) else None,
                "candidate_email": cand.email if (cand and revealed) else None,
                "blind_redacted": not revealed,
                "status": a.status,
                "match_score": a.match_score,
                "total_points": round(pts, 1),
                "matched_skills": _parse_json(a.matched_skills_json, []),
                "missing_skills": _parse_json(a.missing_skills_json, []),
                "evidence_items": [
                    {
                        "title": ev.title,
                        "item_type": ev.item_type,
                        "verification_status": ev.verification_status,
                        "external_url": ev.external_url,
                    }
                    for ev in evidence_items[:6]
                ],
                "cover_note": a.cover_note,
                "recruiter_feedback": a.recruiter_feedback,
                "interview_datetime": a.interview_datetime,
                "interview_mode": a.interview_mode,
                "interview_location_or_link": a.interview_location_or_link,
                "candidate_response_note": a.candidate_response_note,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
        )
    return success_response(message="Applications retrieved.", data=out)


@router.post("/applications/{application_id}/status", response_model=APIResponse)
def update_application_status(
    application_id: str,
    payload: ApplicationStatusUpdate,
    user: User = Depends(require_roles("recruiter")),
    db: Session = Depends(get_db),
):
    """Recruiter shortlists, invites to interview, hires, or rejects with feedback."""
    app_row = db.query(JobApplication).filter(JobApplication.application_id == application_id).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found.")
    job = db.query(JobOpening).filter(JobOpening.job_id == app_row.job_id).first()
    if not job or (job.recruiter_user_id != user.user_id and user.role != "admin"):
        raise HTTPException(status_code=403, detail="Only the owning recruiter can update this application.")

    app_row.status = payload.status
    if payload.recruiter_feedback:
        app_row.recruiter_feedback = payload.recruiter_feedback.strip()
    if payload.interview_datetime:
        app_row.interview_datetime = payload.interview_datetime.strip()
    if payload.interview_mode:
        app_row.interview_mode = payload.interview_mode.strip()
    if payload.interview_location_or_link:
        app_row.interview_location_or_link = payload.interview_location_or_link.strip()
    app_row.updated_at = datetime.now(timezone.utc)

    kind = "interview_invite" if payload.status == "interview_invited" else "recruiter_feedback"
    msg = (
        f"You have been invited to an interview for {job.title} ({app_row.interview_datetime or 'TBD'})."
        if payload.status == "interview_invited"
        else f"Your application status for {job.title} is now '{payload.status}'."
    )
    create_notification(
        db,
        user_id=app_row.candidate_user_id,
        actor_id=user.user_id,
        kind=kind,
        title=f"Application update: {job.title}",
        message=msg,
        link="/jobs",
    )
    db.commit()
    db.refresh(app_row)
    return success_response(
        message="Application status updated.",
        data={"application_id": app_row.application_id, "status": app_row.status},
    )


@router.post("/applications/{application_id}/respond", response_model=APIResponse)
def respond_to_interview_invitation(
    application_id: str,
    payload: InterviewResponseRequest,
    user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    """Student accepts or declines an interview invitation."""
    app_row = db.query(JobApplication).filter(JobApplication.application_id == application_id).first()
    if not app_row or app_row.candidate_user_id != user.user_id:
        raise HTTPException(status_code=404, detail="Application not found.")
    job = db.query(JobOpening).filter(JobOpening.job_id == app_row.job_id).first()

    app_row.status = "interview_accepted" if payload.action == "accept" else "interview_declined"
    app_row.candidate_response_note = payload.note.strip()
    app_row.updated_at = datetime.now(timezone.utc)
    if job:
        create_notification(
            db,
            user_id=job.recruiter_user_id,
            actor_id=user.user_id,
            kind="interview_response",
            title=f"Interview response: {job.title}",
            message=f"{user.full_name} {payload.action}ed the interview invitation.",
            link="/company",
        )
    db.commit()
    return success_response(
        message=f"Interview {payload.action}ed.",
        data={"application_id": app_row.application_id, "status": app_row.status},
    )
