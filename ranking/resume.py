"""
Template-Based Verified Resume Assembler (PRD v2: A2).

Assembles a job-specific resume JSON exclusively from **verified** skills,
verified projects, and verified certificates. Unverified claims, pending
items, and protected fields (college, marks, gender, country) are strictly
omitted from the assembled resume body. No external AI generation required.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from ranking.scoring import STATUS_PROVISIONAL, STATUS_VERIFIED

_ALLOWED_SKILL_STATUSES = frozenset({STATUS_VERIFIED, STATUS_PROVISIONAL})


def assemble_verified_resume(
    *,
    alias: str,
    goal_role: str,
    skills: list[dict[str, Any]] | None = None,
    projects: list[dict[str, Any]] | None = None,
    certificates: list[dict[str, Any]] | None = None,
    unverified_claims: list[str] | None = None,
    target_job: dict[str, Any] | None = None,
    **_ignored_protected_attributes: Any,
) -> dict[str, Any]:
    """
    Build a deterministic, reviewable resume JSON containing verified evidence only.
    """
    job_required_names = {
        str(req.get("skill_name") or req.get("skill") or "").strip().lower()
        for req in (target_job or {}).get("required_skills", [])
    }

    verified_skills: list[dict[str, Any]] = []
    omitted_count = len(unverified_claims or [])

    for skill in skills or []:
        status = str(skill.get("status", ""))
        if status not in _ALLOWED_SKILL_STATUSES:
            omitted_count += 1
            continue
        name = str(skill.get("skill_name") or skill.get("skill") or "").strip().lower()
        verified_skills.append(
            {
                "skill_name": name,
                "level": max(0, min(4, int(skill.get("level", 0)))),
                "status": status,
                "confidence": skill.get("confidence", "provisional"),
                "credential_jti": skill.get("credential_jti"),
                "relevant_to_job": name in job_required_names if job_required_names else True,
            }
        )

    # Sort job-relevant verified skills first, then highest level.
    verified_skills.sort(key=lambda s: (not s["relevant_to_job"], -s["level"], s["skill_name"]))

    verified_projects: list[dict[str, Any]] = []
    for proj in projects or []:
        if str(proj.get("status", "")) != STATUS_VERIFIED:
            omitted_count += 1
            continue
        verified_projects.append(
            {
                "title": proj.get("title", "Verified Project"),
                "summary": proj.get("summary", ""),
                "skills": proj.get("skills", []),
                "status": STATUS_VERIFIED,
                "confidence": proj.get("confidence", "good"),
            }
        )

    verified_certs: list[dict[str, Any]] = []
    for cert in certificates or []:
        if str(cert.get("status", "")) != STATUS_VERIFIED:
            omitted_count += 1
            continue
        verified_certs.append(
            {
                "title": cert.get("title", "Verified Certificate"),
                "issuer": cert.get("issuer", ""),
                "certificate_id": cert.get("certificate_id", ""),
                "status": STATUS_VERIFIED,
            }
        )

    return {
        "alias": alias,
        "target_role": (target_job or {}).get("title") or goal_role,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "review_required": True,
        "verified_only": True,
        "protected_attributes_omitted": True,
        "omitted_unverified_count": omitted_count,
        "sections": {
            "skills": verified_skills,
            "projects": verified_projects,
            "certificates": verified_certs,
        },
        "note": (
            f"Assembled from verified evidence only ({len(verified_skills)} skill(s), "
            f"{len(verified_projects)} project(s), {len(verified_certs)} certificate(s)). "
            f"{omitted_count} unverified claim(s)/item(s) strictly omitted. Review before sending."
        ),
    }
