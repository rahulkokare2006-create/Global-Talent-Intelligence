"""
Points & Cohort Ranking Engine (PRD v2: P1-P8, Principles 1-5).

Exact rules enforced:
- P1: Skill points = level_points[0..4] (0, 100, 250, 450, 700) * confidence_weight
      (good=1.0, provisional=0.6, low=0.3). Capped at 700 per skill.
- P2: Verified project +150 * confidence; verified certificate +50;
      verified course check +50.
- P3: Growth bonus +50 per verified level gain on a new variant, max 1 per day.
- P4: Uploads, referrals, posts, git logs, and unverified claims earn 0 points.
- P5: Professional points (proposed): verified company experience note +200;
      referral leading to verified hire +300; student-confirmed mentoring
      session +50 (max 3 per student per month).
- P6: Separate student and professional leaderboards; filters: overall,
      goal_role, skill, language (filtering only — language never scores!).
- P7: Every score returns a "why these points" breakdown; ties break on confidence.
- P8: Ranks are explicitly labelled "within the cohort".
- Blindness: Leaderboards expose ``alias`` only — never name, email, college,
  marks, gender, or country.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from ranking.scoring import (
    CONFIDENCE_GOOD,
    CONFIDENCE_LOW,
    CONFIDENCE_PROVISIONAL,
    CONFIDENCE_WEIGHTS,
    STATUS_INVALID,
    STATUS_NEEDS_LIVE,
    STATUS_PROVISIONAL,
    STATUS_VERIFIED,
)

# P1 constants
LEVEL_POINTS: dict[int, int] = {
    0: 0,
    1: 100,
    2: 250,
    3: 450,
    4: 700,
}
SKILL_POINTS_CAP = 700.0

# P2 constants
PROJECT_BASE_POINTS = 150.0
CERTIFICATE_POINTS = 50.0
COURSE_CHECK_POINTS = 50.0

# P3 constants
GROWTH_BONUS_POINTS = 50.0
GROWTH_DAILY_CAP = 1

# P4 zero-point event types
ZERO_POINT_TYPES = frozenset(
    {"upload", "referral", "post", "unverified_claim", "git_log"}
)

# P5 professional constants
EXPERIENCE_NOTE_POINTS = 200.0
REFERRAL_HIRED_POINTS = 300.0
MENTORING_SESSION_POINTS = 50.0
MENTORING_MONTHLY_CAP_PER_STUDENT = 3

# Protected keys that must never leak in blind outputs
PROTECTED_KEYS = frozenset(
    {"full_name", "name", "email", "college", "marks", "gpa", "gender", "country"}
)

COHORT_SCOPE_LABEL = "within the cohort"

_SCORING_STATUSES = frozenset({STATUS_VERIFIED, STATUS_PROVISIONAL})


def confidence_weight(confidence: str | None) -> float:
    """Return PRD v2 confidence multiplier (defaults conservatively to low=0.3)."""
    key = (confidence or CONFIDENCE_LOW).strip().lower()
    return CONFIDENCE_WEIGHTS.get(key, CONFIDENCE_WEIGHTS[CONFIDENCE_LOW])


def compute_skill_points(level: int, status: str, confidence: str) -> tuple[float, str]:
    """Compute P1 points for a single skill record (capped at 700)."""
    clamped_level = max(0, min(4, int(level)))
    if status not in _SCORING_STATUSES:
        return 0.0, f"Status '{status}' earns 0 points (only Verified/Provisional count)."
    base = LEVEL_POINTS[clamped_level]
    weight = confidence_weight(confidence)
    pts = round(min(SKILL_POINTS_CAP, base * weight), 2)
    return pts, f"Level {clamped_level} ({base} pts) x {confidence} ({weight:.1f}) = {pts:.2f} pts (cap 700/skill)."


def calculate_user_points(
    *,
    skills: list[dict[str, Any]] | None = None,
    events: list[dict[str, Any]] | None = None,
    **_ignored_protected_attributes: Any,
) -> dict[str, Any]:
    """
    Calculate a user's full PRD v2 points summary and "why these points" ledger.

    Any extra keyword arguments (``college``, ``marks``, ``name``, ``gender``,
    ``country``, ``language``) are intentionally ignored (Principle 4).
    """
    skill_records = skills or []
    event_records = events or []

    breakdown: list[dict[str, Any]] = []
    skill_best_points: dict[str, float] = {}
    skill_totals_detail: dict[str, dict[str, Any]] = {}
    confidence_samples: list[float] = []

    # 1. P1 — Skill points (take best verified score per skill, strictly capped at 700)
    for rec in skill_records:
        skill_name = str(rec.get("skill_name") or rec.get("skill") or "").strip().lower()
        if not skill_name:
            continue
        level = int(rec.get("level", 0))
        status = str(rec.get("status", STATUS_PROVISIONAL))
        conf = str(rec.get("confidence", CONFIDENCE_LOW)).strip().lower()
        pts, reason = compute_skill_points(level, status, conf)

        if status in _SCORING_STATUSES:
            confidence_samples.append(confidence_weight(conf))

        prev = skill_best_points.get(skill_name, -1.0)
        if pts > prev:
            skill_best_points[skill_name] = pts
            skill_totals_detail[skill_name] = {
                "skill_name": skill_name,
                "level": max(0, min(4, level)),
                "status": status,
                "confidence": conf,
                "confidence_weight": confidence_weight(conf),
                "points": pts,
                "cap": SKILL_POINTS_CAP,
                "reason": reason,
            }

    skill_points_total = 0.0
    for skill_name, detail in sorted(skill_totals_detail.items()):
        capped_pts = round(min(SKILL_POINTS_CAP, detail["points"]), 2)
        skill_points_total += capped_pts
        breakdown.append(
            {
                "category": "skill",
                "event_type": "skill_level",
                "skill_name": skill_name,
                "status": detail["status"],
                "confidence": detail["confidence"],
                "points": capped_pts,
                "reason": detail["reason"],
            }
        )

    # Track anti-gaming caps across events
    growth_by_day: dict[str, int] = defaultdict(int)
    mentoring_by_student_month: dict[tuple[str, str], int] = defaultdict(int)
    seen_event_refs: set[str] = set()

    evidence_points_total = 0.0
    growth_points_total = 0.0
    professional_points_total = 0.0
    excluded_zero_count = 0

    for evt in event_records:
        etype = str(evt.get("event_type", "")).strip().lower()
        status = str(evt.get("status", STATUS_PROVISIONAL)).strip()
        conf = str(evt.get("confidence", CONFIDENCE_PROVISIONAL)).strip().lower()
        skill_name = evt.get("skill_name")
        event_date = str(evt.get("event_date", ""))[:10] or "unknown"
        event_month = event_date[:7] if len(event_date) >= 7 else "unknown"
        source_ref = str(evt.get("source_ref") or "").strip()
        weight = confidence_weight(conf)

        # P4 — Always 0 points for uploads, referrals, posts, git logs, unverified claims
        if etype in ZERO_POINT_TYPES:
            excluded_zero_count += 1
            breakdown.append(
                {
                    "category": "excluded",
                    "event_type": etype,
                    "skill_name": skill_name,
                    "status": status,
                    "confidence": conf,
                    "points": 0.0,
                    "event_date": event_date,
                    "reason": f"'{etype}' earns 0 points under PRD rule P4 (evidence over claims).",
                }
            )
            continue

        # Reject non-scoring statuses for all bonus events
        if status not in _SCORING_STATUSES:
            excluded_zero_count += 1
            breakdown.append(
                {
                    "category": "excluded",
                    "event_type": etype,
                    "skill_name": skill_name,
                    "status": status,
                    "confidence": conf,
                    "points": 0.0,
                    "event_date": event_date,
                    "reason": f"Status '{status}' earns 0 points until verified.",
                }
            )
            continue

        # Deduplicate repeated source_ref values to prevent double counting
        if source_ref and f"{etype}:{source_ref}" in seen_event_refs:
            excluded_zero_count += 1
            breakdown.append(
                {
                    "category": "excluded",
                    "event_type": etype,
                    "skill_name": skill_name,
                    "status": status,
                    "confidence": conf,
                    "points": 0.0,
                    "event_date": event_date,
                    "reason": f"Duplicate reference '{source_ref}' already counted (0 additional points).",
                }
            )
            continue
        if source_ref:
            seen_event_refs.add(f"{etype}:{source_ref}")

        # P2 — Verified project, certificate, course check
        if etype == "project":
            pts = round(PROJECT_BASE_POINTS * weight, 2)
            evidence_points_total += pts
            confidence_samples.append(weight)
            breakdown.append(
                {
                    "category": "evidence",
                    "event_type": etype,
                    "skill_name": skill_name,
                    "status": status,
                    "confidence": conf,
                    "points": pts,
                    "event_date": event_date,
                    "reason": f"Verified project: {PROJECT_BASE_POINTS:.0f} x {conf} ({weight:.1f}) = {pts:.2f} pts (rule P2).",
                }
            )
        elif etype == "certificate":
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Certificate not confirmed in issuer registry; earns 0 points until Verified (rule V6/P2).",
                    }
                )
            else:
                evidence_points_total += CERTIFICATE_POINTS
                confidence_samples.append(weight)
                breakdown.append(
                    {
                        "category": "evidence",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": CERTIFICATE_POINTS,
                        "event_date": event_date,
                        "reason": f"Verified certificate (issuer record found): +{CERTIFICATE_POINTS:.0f} pts (rule P2).",
                    }
                )
        elif etype == "course_check":
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Course check not yet Verified; earns 0 points (rule V7/P2).",
                    }
                )
            else:
                evidence_points_total += COURSE_CHECK_POINTS
                confidence_samples.append(weight)
                breakdown.append(
                    {
                        "category": "evidence",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": COURSE_CHECK_POINTS,
                        "event_date": event_date,
                        "reason": f"Verified course knowledge check: +{COURSE_CHECK_POINTS:.0f} pts (rule P2).",
                    }
                )
        # P3 — Growth bonus (max 1 per UTC day)
        elif etype == "growth_bonus":
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Growth bonus requires a Verified level gain on a new variant (rule P3).",
                    }
                )
            elif growth_by_day[event_date] >= GROWTH_DAILY_CAP:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": f"Daily growth bonus cap ({GROWTH_DAILY_CAP}/day) already reached on {event_date} (rule P3).",
                    }
                )
            else:
                growth_by_day[event_date] += 1
                growth_points_total += GROWTH_BONUS_POINTS
                breakdown.append(
                    {
                        "category": "growth",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": GROWTH_BONUS_POINTS,
                        "event_date": event_date,
                        "reason": f"Verified level gain on new variant ({event_date}): +{GROWTH_BONUS_POINTS:.0f} pts (max 1/day, rule P3).",
                    }
                )
        # P5 — Professional points (proposed)
        elif etype == "experience_note":
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Company experience note must be Verified to earn +200 pts (rule P5).",
                    }
                )
            else:
                professional_points_total += EXPERIENCE_NOTE_POINTS
                confidence_samples.append(CONFIDENCE_WEIGHTS[CONFIDENCE_GOOD])
                breakdown.append(
                    {
                        "category": "professional",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": EXPERIENCE_NOTE_POINTS,
                        "event_date": event_date,
                        "reason": f"Verified company experience note: +{EXPERIENCE_NOTE_POINTS:.0f} pts (rule P5, proposed).",
                    }
                )
        elif etype == "referral_hired":
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Referral earns 0 points unless it leads to a Verified hire (rule P4/P5).",
                    }
                )
            else:
                professional_points_total += REFERRAL_HIRED_POINTS
                confidence_samples.append(CONFIDENCE_WEIGHTS[CONFIDENCE_GOOD])
                breakdown.append(
                    {
                        "category": "professional",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": REFERRAL_HIRED_POINTS,
                        "event_date": event_date,
                        "reason": f"Referral led to a Verified hire: +{REFERRAL_HIRED_POINTS:.0f} pts (rule P5, proposed).",
                    }
                )
        elif etype == "mentoring_session":
            target_student = str(evt.get("target_user_id") or "unspecified")
            cap_key = (target_student, event_month)
            if status != STATUS_VERIFIED:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": "Mentoring session must be confirmed by the student to earn +50 pts (rule P5).",
                    }
                )
            elif mentoring_by_student_month[cap_key] >= MENTORING_MONTHLY_CAP_PER_STUDENT:
                excluded_zero_count += 1
                breakdown.append(
                    {
                        "category": "excluded",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": 0.0,
                        "event_date": event_date,
                        "reason": f"Monthly cap ({MENTORING_MONTHLY_CAP_PER_STUDENT}/student/month) reached for {event_month} (rule P5).",
                    }
                )
            else:
                mentoring_by_student_month[cap_key] += 1
                professional_points_total += MENTORING_SESSION_POINTS
                confidence_samples.append(weight)
                breakdown.append(
                    {
                        "category": "professional",
                        "event_type": etype,
                        "skill_name": skill_name,
                        "status": status,
                        "confidence": conf,
                        "points": MENTORING_SESSION_POINTS,
                        "event_date": event_date,
                        "reason": f"Student-confirmed mentoring session ({mentoring_by_student_month[cap_key]}/{MENTORING_MONTHLY_CAP_PER_STUDENT} in {event_month}): +{MENTORING_SESSION_POINTS:.0f} pts (rule P5).",
                    }
                )
        else:
            excluded_zero_count += 1
            breakdown.append(
                {
                    "category": "excluded",
                    "event_type": etype or "unknown",
                    "skill_name": skill_name,
                    "status": status,
                    "confidence": conf,
                    "points": 0.0,
                    "event_date": event_date,
                    "reason": "Unrecognised event type earns 0 points by default (evidence over claims).",
                }
            )

    total_points = round(
        skill_points_total + evidence_points_total + growth_points_total + professional_points_total,
        2,
    )
    avg_confidence = (
        round(sum(confidence_samples) / len(confidence_samples), 2)
        if confidence_samples
        else 0.0
    )

    why_summary = (
        f"Total {total_points:.2f} pts = Skills {skill_points_total:.2f} + "
        f"Verified evidence {evidence_points_total:.2f} + Growth {growth_points_total:.2f} + "
        f"Professional {professional_points_total:.2f}. "
        f"Average confidence: {avg_confidence:.2f}. "
        f"Excluded 0-point items: {excluded_zero_count}."
    )

    return {
        "total_points": total_points,
        "skill_points": round(skill_points_total, 2),
        "evidence_points": round(evidence_points_total, 2),
        "growth_points": round(growth_points_total, 2),
        "professional_points": round(professional_points_total, 2),
        "average_confidence": avg_confidence,
        "excluded_zero_count": excluded_zero_count,
        "skills": [skill_totals_detail[k] for k in sorted(skill_totals_detail)],
        "breakdown": breakdown,
        "why": why_summary,
    }


def strip_protected_fields(entry: dict[str, Any]) -> dict[str, Any]:
    """Ensure blind responses never leak protected attributes."""
    return {k: v for k, v in entry.items() if k.lower() not in PROTECTED_KEYS}


def rank_leaderboard(
    members: list[dict[str, Any]],
    *,
    board: str = "student",
    goal_role: str | None = None,
    skill: str | None = None,
    language: str | None = None,
) -> list[dict[str, Any]]:
    """
    Build a separate ``student`` or ``professional`` blind leaderboard (P6-P8).

    - ``language`` filters which members are shown; it NEVER alters points.
    - Ties break on ``average_confidence`` descending, then ``alias`` ascending.
    - Every rank is explicitly labelled ``"within the cohort"``.
    """
    board_key = board.strip().lower()
    role_filter = (goal_role or "").strip().lower()
    skill_filter = (skill or "").strip().lower()
    lang_filter = (language or "").strip().lower()

    eligible: list[dict[str, Any]] = []
    for member in members:
        if str(member.get("board", "student")).strip().lower() != board_key:
            continue
        if role_filter and role_filter != "overall":
            if str(member.get("goal_role", "")).strip().lower() != role_filter:
                continue
        if lang_filter and lang_filter != "all":
            if str(member.get("language", "")).strip().lower() != lang_filter:
                continue

        pts_result = calculate_user_points(
            skills=member.get("skills", []),
            events=member.get("events", []),
        )

        # When filtering by a single skill, rank by that skill's capped points (P1).
        if skill_filter and skill_filter != "overall":
            matched_skill = next(
                (s for s in pts_result["skills"] if s["skill_name"] == skill_filter),
                None,
            )
            if matched_skill is None:
                continue
            rank_points = matched_skill["points"]
            rank_confidence = matched_skill["confidence_weight"]
            rank_why = f"Skill filter '{skill_filter}': {matched_skill['reason']}"
        else:
            rank_points = pts_result["total_points"]
            rank_confidence = pts_result["average_confidence"]
            rank_why = pts_result["why"]

        row = strip_protected_fields(
            {
                "user_id": member.get("user_id"),
                "alias": member.get("alias", "anon-member"),
                "board": board_key,
                "goal_role": member.get("goal_role", "General"),
                "language": member.get("language", "en"),
                "is_seeded_cohort": bool(member.get("is_seeded_cohort", False)),
                "total_points": pts_result["total_points"],
                "ranked_points": round(rank_points, 2),
                "average_confidence": round(rank_confidence, 2),
                "skill_count": len(pts_result["skills"]),
                "top_skills": [
                    {
                        "skill_name": s["skill_name"],
                        "level": s["level"],
                        "status": s["status"],
                        "confidence": s["confidence"],
                        "points": s["points"],
                    }
                    for s in sorted(pts_result["skills"], key=lambda x: (-x["points"], x["skill_name"]))[:3]
                ],
                "why": rank_why,
            }
        )
        eligible.append(row)

    # P7: Rank by points DESC, ties break on confidence DESC, then alias ASC.
    eligible.sort(
        key=lambda r: (-r["ranked_points"], -r["average_confidence"], str(r["alias"]).lower())
    )

    cohort_size = len(eligible)
    for idx, row in enumerate(eligible, start=1):
        row["rank"] = idx
        row["cohort_size"] = cohort_size
        row["cohort_scope"] = COHORT_SCOPE_LABEL
        row["rank_label"] = f"#{idx} of {cohort_size} {COHORT_SCOPE_LABEL}"
        if idx > 1 and eligible[idx - 2]["ranked_points"] == row["ranked_points"]:
            row["tie_break_note"] = "Tied on points; ordered by confidence."
        else:
            row["tie_break_note"] = None

    return eligible
