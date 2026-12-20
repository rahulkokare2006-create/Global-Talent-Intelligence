"""
Blind Candidate-to-Job Matching & Gap Comparison Engine (PRD v2: G1, I2, I3).

- Ranks candidates strictly on **proven** skill levels (Verified / Provisional),
  weighted by requirement weight and scaled by confidence weight.
- Blind view: strips protected attributes (name, email, college, marks, gender,
  country, language) from every match result.
- Explicitly flags ``claimed_but_not_demonstrated`` skills separately from
  proven skills — claimed skills never raise a match percentage.
"""

from __future__ import annotations

from typing import Any

from ranking.points import CONFIDENCE_WEIGHTS, strip_protected_fields
from ranking.scoring import CONFIDENCE_LOW, STATUS_PROVISIONAL, STATUS_VERIFIED

_PROVEN_STATUSES = frozenset({STATUS_VERIFIED, STATUS_PROVISIONAL})


def match_candidate_to_job(
    *,
    candidate: dict[str, Any],
    job: dict[str, Any],
    **_ignored_protected_attributes: Any,
) -> dict[str, Any]:
    """
    Compare a candidate's proven skill levels with a job's required skills.

    Returns match percentage (0.00-100.00), matched skills, gaps, and
    ``claimed_but_not_demonstrated`` skills — strictly blind.
    """
    required_skills: list[dict[str, Any]] = job.get("required_skills", [])
    proven_map: dict[str, dict[str, Any]] = {}
    for skill in candidate.get("skills", []):
        name = str(skill.get("skill_name") or skill.get("skill") or "").strip().lower()
        if not name:
            continue
        status = str(skill.get("status", ""))
        if status in _PROVEN_STATUSES:
            existing = proven_map.get(name)
            level = max(0, min(4, int(skill.get("level", 0))))
            conf = str(skill.get("confidence", CONFIDENCE_LOW)).strip().lower()
            weight = CONFIDENCE_WEIGHTS.get(conf, CONFIDENCE_WEIGHTS[CONFIDENCE_LOW])
            effective = level * weight
            if existing is None or effective > existing["effective_level"]:
                proven_map[name] = {
                    "skill_name": name,
                    "level": level,
                    "status": status,
                    "confidence": conf,
                    "confidence_weight": weight,
                    "effective_level": effective,
                }

    claimed_raw = {
        str(c).strip().lower() for c in candidate.get("claimed_skills", []) if str(c).strip()
    }
    claimed_not_demonstrated = sorted(s for s in claimed_raw if s not in proven_map)

    if not required_skills:
        return strip_protected_fields(
            {
                "user_id": candidate.get("user_id"),
                "alias": candidate.get("alias", "anon-candidate"),
                "match_percentage": 0.0,
                "average_confidence": 0.0,
                "matched_skills": [],
                "gap_skills": [],
                "claimed_but_not_demonstrated": claimed_not_demonstrated,
                "why": "Job specifies no required skills yet.",
            }
        )

    total_weight = 0.0
    earned_weight = 0.0
    conf_samples: list[float] = []
    matched_skills: list[dict[str, Any]] = []
    gap_skills: list[dict[str, Any]] = []

    for req in required_skills:
        skill_name = str(req.get("skill_name") or req.get("skill") or "").strip().lower()
        min_level = max(1, min(4, int(req.get("min_level", 1))))
        req_weight = max(0.1, float(req.get("weight", 1.0)))
        total_weight += req_weight

        proven = proven_map.get(skill_name)
        if proven is None:
            gap_skills.append(
                {
                    "skill_name": skill_name,
                    "required_level": min_level,
                    "proven_level": 0,
                    "gap": min_level,
                    "reason": f"No verified evidence for '{skill_name}' (required Level {min_level}).",
                }
            )
            continue

        conf_samples.append(proven["confidence_weight"])
        ratio = min(1.0, proven["level"] / min_level) * proven["confidence_weight"]
        earned_weight += req_weight * ratio

        entry = {
            "skill_name": skill_name,
            "required_level": min_level,
            "proven_level": proven["level"],
            "status": proven["status"],
            "confidence": proven["confidence"],
            "contribution_pct": round(ratio * 100.0, 2),
        }
        if proven["level"] >= min_level:
            matched_skills.append(entry)
        else:
            gap_skills.append(
                {
                    "skill_name": skill_name,
                    "required_level": min_level,
                    "proven_level": proven["level"],
                    "gap": min_level - proven["level"],
                    "status": proven["status"],
                    "confidence": proven["confidence"],
                    "reason": f"Proven Level {proven['level']} ({proven['confidence']}) is below required Level {min_level}.",
                }
            )

    match_pct = round((earned_weight / total_weight) * 100.0, 2) if total_weight > 0 else 0.0
    avg_conf = round(sum(conf_samples) / len(conf_samples), 2) if conf_samples else 0.0

    why = (
        f"Matched {len(matched_skills)}/{len(required_skills)} required skill(s) "
        f"on proven evidence only ({match_pct:.2f}%, confidence {avg_conf:.2f})."
    )
    if claimed_not_demonstrated:
        why += f" {len(claimed_not_demonstrated)} claimed skill(s) omitted from scoring until verified."

    return strip_protected_fields(
        {
            "user_id": candidate.get("user_id"),
            "alias": candidate.get("alias", "anon-candidate"),
            "job_id": job.get("job_id"),
            "job_title": job.get("title"),
            "match_percentage": match_pct,
            "average_confidence": avg_conf,
            "matched_skills": matched_skills,
            "gap_skills": gap_skills,
            "claimed_but_not_demonstrated": claimed_not_demonstrated,
            "why": why,
        }
    )


def rank_candidates_for_job(
    *,
    candidates: list[dict[str, Any]],
    job: dict[str, Any],
) -> list[dict[str, Any]]:
    """Rank candidates blind for a job posting; ties break on confidence."""
    results = [match_candidate_to_job(candidate=c, job=job) for c in candidates]
    results.sort(
        key=lambda r: (-r["match_percentage"], -r["average_confidence"], str(r["alias"]).lower())
    )
    total = len(results)
    for idx, row in enumerate(results, start=1):
        row["rank"] = idx
        row["cohort_scope"] = "within the cohort"
        row["rank_label"] = f"#{idx} of {total} within the cohort"
    return results
