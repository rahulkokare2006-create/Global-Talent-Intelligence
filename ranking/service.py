"""
Database & Cross-Module Service Layer for Ranking (Developer 2).

Connects SQLAlchemy models (``ranking_*`` tables in the shared SQLite DB)
with the pure-Python AI engines in this package. Other modules
(``assessment/``, ``professional/``, ``recruitment/``) may import the helper
functions here OR call the HTTP endpoints under ``/api/v1/ranking/*``.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from backend.models import User
from ranking.feedback import generate_learning_roadmap
from ranking.matching import match_candidate_to_job, rank_candidates_for_job
from ranking.mock_data import FICTIONAL_COHORT_PEERS, SAMPLE_JOBS, SEEDED_REAL_PROFILES
from ranking.models import RankingMemberProfile, RankingPointEvent, RankingSkillLevel
from ranking.points import calculate_user_points, compute_skill_points, rank_leaderboard, strip_protected_fields
from ranking.resume import assemble_verified_resume
from ranking.scoring import STATUS_PROVISIONAL, STATUS_VERIFIED, SkillScoreResult


def ensure_ranking_seeded(db: Session) -> None:
    """
    Idempotently seed ranking records for existing ``users.user_id`` rows.

    Only touches ``ranking_*`` tables and respects ``PRAGMA foreign_keys=ON``.
    """
    if db.query(RankingMemberProfile).count() > 0:
        return

    existing_user_ids = {row[0] for row in db.query(User.user_id).all()}
    created = False

    for entry in SEEDED_REAL_PROFILES:
        uid = entry["user_id"]
        if uid not in existing_user_ids:
            continue
        db.add(
            RankingMemberProfile(
                user_id=uid,
                alias=entry["alias"],
                board=entry["board"],
                goal_role=entry["goal_role"],
                language=entry["language"],
                claimed_skills_json=json.dumps(entry.get("claimed_skills", [])),
            )
        )
        for skill in entry.get("skills", []):
            db.add(
                RankingSkillLevel(
                    user_id=uid,
                    skill_name=skill["skill_name"],
                    level=skill["level"],
                    status=skill["status"],
                    confidence=skill["confidence"],
                    plausible_range=skill.get("plausible_range", "[0, 1]"),
                    why=skill.get("why", ""),
                    credential_jti=skill.get("credential_jti"),
                    variant_id=skill.get("variant_id"),
                )
            )
        for evt in entry.get("events", []):
            db.add(
                RankingPointEvent(
                    user_id=uid,
                    event_type=evt["event_type"],
                    skill_name=evt.get("skill_name"),
                    title=evt.get("title", ""),
                    status=evt.get("status", "Verified"),
                    confidence=evt.get("confidence", "good"),
                    target_user_id=evt.get("target_user_id"),
                    source_ref=evt.get("source_ref"),
                    event_date=evt["event_date"],
                )
            )
        created = True

    if created:
        db.commit()


def _profile_to_member_dict(
    profile: RankingMemberProfile,
    skills: list[RankingSkillLevel],
    events: list[RankingPointEvent],
) -> dict[str, Any]:
    try:
        claimed = json.loads(profile.claimed_skills_json or "[]")
    except json.JSONDecodeError:
        claimed = []

    return {
        "user_id": profile.user_id,
        "alias": profile.alias,
        "board": profile.board,
        "goal_role": profile.goal_role,
        "language": profile.language,
        "is_seeded_cohort": False,
        "claimed_skills": claimed,
        "skills": [
            {
                "skill_name": s.skill_name,
                "level": s.level,
                "status": s.status,
                "confidence": s.confidence,
                "plausible_range": s.plausible_range,
                "why": s.why,
                "credential_jti": s.credential_jti,
                "variant_id": s.variant_id,
            }
            for s in skills
        ],
        "events": [
            {
                "id": e.id,
                "event_type": e.event_type,
                "skill_name": e.skill_name,
                "title": e.title,
                "status": e.status,
                "confidence": e.confidence,
                "target_user_id": e.target_user_id,
                "source_ref": e.source_ref,
                "event_date": e.event_date,
            }
            for e in events
        ],
    }


def load_all_members(db: Session, include_cohort_peers: bool = True) -> list[dict[str, Any]]:
    """Load DB-backed ranking members plus optional fictional cohort peers."""
    ensure_ranking_seeded(db)
    profiles = db.query(RankingMemberProfile).all()
    skills_all = db.query(RankingSkillLevel).all()
    events_all = db.query(RankingPointEvent).order_by(RankingPointEvent.event_date.asc(), RankingPointEvent.id.asc()).all()

    skills_by_user: dict[str, list[RankingSkillLevel]] = {}
    for s in skills_all:
        skills_by_user.setdefault(s.user_id, []).append(s)

    events_by_user: dict[str, list[RankingPointEvent]] = {}
    for e in events_all:
        events_by_user.setdefault(e.user_id, []).append(e)

    members = [
        _profile_to_member_dict(p, skills_by_user.get(p.user_id, []), events_by_user.get(p.user_id, []))
        for p in profiles
    ]
    if include_cohort_peers:
        members.extend(FICTIONAL_COHORT_PEERS)
    return members


def get_member(db: Session, user_id: str, include_cohort_peers: bool = True) -> dict[str, Any] | None:
    """Return one blind member record (DB user or fictional cohort peer)."""
    for member in load_all_members(db, include_cohort_peers=include_cohort_peers):
        if member["user_id"] == user_id:
            return member
    return None


def get_leaderboard_data(
    db: Session,
    *,
    board: str = "student",
    goal_role: str | None = None,
    skill: str | None = None,
    language: str | None = None,
    include_cohort_peers: bool = True,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    """Return paginated blind leaderboard with exact API_CONTRACTS.md pagination meta."""
    members = load_all_members(db, include_cohort_peers=include_cohort_peers)
    ranked = rank_leaderboard(
        members,
        board=board,
        goal_role=goal_role,
        skill=skill,
        language=language,
    )
    total_items = len(ranked)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    start = max(0, (page - 1) * page_size)
    end = start + page_size

    return {
        "board": board,
        "cohort_scope": "within the cohort",
        "filters": {
            "goal_role": goal_role or "overall",
            "skill": skill or "overall",
            "language": language or "all",
        },
        "items": ranked[start:end],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": total_pages,
        },
    }


def get_user_points_detail(db: Session, user_id: str) -> dict[str, Any] | None:
    """Return full points ledger + cohort rank + 'why these points' for a user."""
    member = get_member(db, user_id, include_cohort_peers=True)
    if not member:
        return None

    pts = calculate_user_points(skills=member.get("skills", []), events=member.get("events", []))
    board_rows = rank_leaderboard(
        load_all_members(db, include_cohort_peers=True),
        board=member["board"],
    )
    rank_info = next((r for r in board_rows if r["user_id"] == user_id), None)

    return strip_protected_fields(
        {
            "user_id": member["user_id"],
            "alias": member["alias"],
            "board": member["board"],
            "goal_role": member["goal_role"],
            "language": member["language"],
            "is_seeded_cohort": bool(member.get("is_seeded_cohort", False)),
            "rank": rank_info["rank"] if rank_info else None,
            "cohort_size": rank_info["cohort_size"] if rank_info else None,
            "rank_label": rank_info["rank_label"] if rank_info else "Unranked within the cohort",
            "cohort_scope": "within the cohort",
            **pts,
        }
    )


def get_user_summary(db: Session, user_id: str) -> dict[str, Any] | None:
    """Lightweight blind integration summary for Dev 3 (professional) & Dev 4 (recruitment)."""
    detail = get_user_points_detail(db, user_id)
    if not detail:
        return None
    return {
        "user_id": detail["user_id"],
        "alias": detail["alias"],
        "board": detail["board"],
        "goal_role": detail["goal_role"],
        "total_points": detail["total_points"],
        "average_confidence": detail["average_confidence"],
        "rank": detail["rank"],
        "rank_label": detail["rank_label"],
        "cohort_scope": "within the cohort",
        "verified_skills": [
            {
                "skill_name": s["skill_name"],
                "level": s["level"],
                "status": s["status"],
                "confidence": s["confidence"],
                "points": s["points"],
            }
            for s in detail["skills"]
        ],
    }


def record_point_event(
    db: Session,
    *,
    user_id: str,
    event_type: str,
    skill_name: str | None = None,
    title: str = "",
    status: str = "Verified",
    confidence: str = "good",
    target_user_id: str | None = None,
    source_ref: str | None = None,
    event_date: str | None = None,
) -> dict[str, Any]:
    """Persist a point event for an existing DB user and return recalculated points."""
    ensure_ranking_seeded(db)
    profile = db.query(RankingMemberProfile).filter(RankingMemberProfile.user_id == user_id).first()
    if not profile:
        # Auto-create a blind ranking profile only if the user exists in shared `users`
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise LookupError(f"No user exists for user_id {user_id}.")
        board = "professional" if user.role == "recruiter" else "student"
        profile = RankingMemberProfile(
            user_id=user.user_id,
            alias=f"member-{user.user_id[:6]}",
            board=board,
            goal_role="Backend Engineer",
            language="en",
            claimed_skills_json="[]",
        )
        db.add(profile)
        db.flush()

    date_str = (event_date or datetime.now(timezone.utc).strftime("%Y-%m-%d"))[:10]
    event = RankingPointEvent(
        user_id=user_id,
        event_type=event_type.strip().lower(),
        skill_name=(skill_name or "").strip().lower() or None,
        title=title.strip(),
        status=status.strip(),
        confidence=confidence.strip().lower(),
        target_user_id=target_user_id,
        source_ref=source_ref,
        event_date=date_str,
    )
    db.add(event)
    db.commit()

    updated = get_user_points_detail(db, user_id)
    return {
        "recorded_event": {
            "id": event.id,
            "user_id": event.user_id,
            "event_type": event.event_type,
            "status": event.status,
            "confidence": event.confidence,
            "event_date": event.event_date,
        },
        "points_summary": updated,
    }


def find_job(job_id: str | None) -> dict[str, Any]:
    """Return a sample job posting or default to the first kit job."""
    if job_id:
        for job in SAMPLE_JOBS:
            if job["job_id"] == job_id:
                return job
    return SAMPLE_JOBS[0]


def run_job_matching(
    db: Session,
    *,
    job_id: str | None = None,
    title: str | None = None,
    required_skills: list[dict[str, Any]] | None = None,
    include_cohort_peers: bool = True,
) -> dict[str, Any]:
    """Rank student candidates blindly against a job posting (G1, I2, I3)."""
    if required_skills:
        job = {
            "job_id": job_id or "custom-job",
            "title": title or "Custom Role",
            "required_skills": required_skills,
        }
    else:
        job = find_job(job_id)

    students = [
        m for m in load_all_members(db, include_cohort_peers=include_cohort_peers) if m["board"] == "student"
    ]
    ranked = rank_candidates_for_job(candidates=students, job=job)
    return {
        "job": job,
        "cohort_scope": "within the cohort",
        "blind_view": True,
        "candidates": ranked,
    }


def build_resume_for_user(db: Session, user_id: str, job_id: str | None = None) -> dict[str, Any] | None:
    """Assemble verified-only resume JSON for a user (A2)."""
    member = get_member(db, user_id, include_cohort_peers=True)
    if not member:
        return None
    job = find_job(job_id) if job_id else None
    projects = [
        {"title": e.get("title") or "Verified Project", "status": e.get("status"), "confidence": e.get("confidence")}
        for e in member.get("events", [])
        if e.get("event_type") == "project"
    ]
    certs = [
        {"title": e.get("title") or "Verified Certificate", "status": e.get("status"), "certificate_id": e.get("source_ref") or ""}
        for e in member.get("events", [])
        if e.get("event_type") == "certificate"
    ]
    unverified = list(member.get("claimed_skills", []))
    return assemble_verified_resume(
        alias=member["alias"],
        goal_role=member["goal_role"],
        skills=member.get("skills", []),
        projects=projects,
        certificates=certs,
        unverified_claims=unverified,
        target_job=job,
    )


def build_roadmap_for_user(
    db: Session,
    *,
    user_id: str | None = None,
    job_id: str | None = None,
    rejection_reason_codes: list[str] | None = None,
    language: str = "en",
    data_use: str = "low",
    weekly_hours: float = 6.0,
) -> dict[str, Any]:
    """Generate gap-based week-by-week + multi-year roadmap (A3, A4, G2-G4)."""
    gap_skills: list[dict[str, Any]] = []
    if user_id and job_id:
        member = get_member(db, user_id, include_cohort_peers=True)
        if member:
            match = match_candidate_to_job(candidate=member, job=find_job(job_id))
            gap_skills = match.get("gap_skills", [])

    return generate_learning_roadmap(
        gap_skills=gap_skills,
        rejection_reason_codes=rejection_reason_codes or [],
        language=language,
        data_use=data_use,
        weekly_hours=weekly_hours,
    )


def apply_assessment_outcome(
    db: Session,
    *,
    user_id: str,
    skill_name: str,
    score_result: SkillScoreResult,
    source_ref: str,
    title: str,
) -> dict[str, Any] | None:
    """
    Persist a verified/provisional skill outcome from an adaptive or coding assessment.

    Uses existing PRD v2 P1/P3 scoring rules:
    - Does not award points when status is not Verified/Provisional or level == 0.
    - Prevents duplicate growth bonuses via ``source_ref``.
    - Never downgrades an existing higher verified skill score.
    """
    ensure_ranking_seeded(db)
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        return None

    norm_skill = skill_name.strip().lower()
    eligible = score_result.status in (STATUS_VERIFIED, STATUS_PROVISIONAL) and score_result.level > 0
    if not eligible:
        return {
            "updated": False,
            "skill_name": norm_skill,
            "level": score_result.level,
            "status": score_result.status,
            "points_summary": get_user_points_detail(db, user_id),
        }

    new_pts, _ = compute_skill_points(
        score_result.level, score_result.status, score_result.confidence
    )
    existing_rows = (
        db.query(RankingSkillLevel)
        .filter(
            RankingSkillLevel.user_id == user_id,
            RankingSkillLevel.skill_name == norm_skill,
        )
        .all()
    )
    best_existing_pts = 0.0
    best_existing_level = 0
    for row in existing_rows:
        pts, _ = compute_skill_points(row.level, row.status, row.confidence)
        if pts > best_existing_pts:
            best_existing_pts = pts
        if row.status == STATUS_VERIFIED and row.level > best_existing_level:
            best_existing_level = row.level

    skill_updated = False
    if new_pts > best_existing_pts:
        skill_updated = True
        db.add(
            RankingSkillLevel(
                user_id=user_id,
                skill_name=norm_skill,
                level=score_result.level,
                status=score_result.status,
                confidence=score_result.confidence,
                plausible_range=str(score_result.plausible_range),
                why=score_result.why,
                variant_id=source_ref,
            )
        )

        # Award P3 growth_bonus only if verified level strictly increased and source_ref not yet recorded
        if (
            score_result.status == STATUS_VERIFIED
            and score_result.level > best_existing_level
        ):
            already_awarded = (
                db.query(RankingPointEvent)
                .filter(
                    RankingPointEvent.user_id == user_id,
                    RankingPointEvent.event_type == "growth_bonus",
                    RankingPointEvent.source_ref == source_ref,
                )
                .first()
            )
            if not already_awarded:
                db.add(
                    RankingPointEvent(
                        user_id=user_id,
                        event_type="growth_bonus",
                        skill_name=norm_skill,
                        title=title,
                        status=STATUS_VERIFIED,
                        confidence=score_result.confidence,
                        source_ref=source_ref,
                        event_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    )
                )

    db.commit()
    return {
        "updated": skill_updated,
        "skill_name": norm_skill,
        "level": score_result.level,
        "status": score_result.status,
        "points_summary": get_user_points_detail(db, user_id),
    }
