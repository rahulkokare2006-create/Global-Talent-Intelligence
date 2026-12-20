"""
Rejection Feedback -> Skill Gaps -> Learning Roadmap Engine (PRD v2: A3, A4, G2, G3, G4).

- Maps structured rejection reason codes to exact skill gaps (A3).
- Builds a prerequisite-ordered week-by-week roadmap using an offline free
  resource catalog filtered by language, data use, and weekly hours (G2, A4).
- Also builds a multi-year milestone plan for school/college learners (G3).
- Reminds learners that completing an activity prompts verification and awards
  0 points before verification (G4).
"""

from __future__ import annotations

import math
from typing import Any

# Structured rejection reason codes (A3)
REJECTION_REASON_MAP: dict[str, dict[str, Any]] = {
    "SQL_BELOW_LEVEL": {
        "skill_name": "sql",
        "gap_levels": 1,
        "message": "SQL level is below the role requirement.",
    },
    "PYTHON_BELOW_LEVEL": {
        "skill_name": "python",
        "gap_levels": 1,
        "message": "Python demonstrated level is below the role requirement.",
    },
    "JS_BELOW_LEVEL": {
        "skill_name": "javascript",
        "gap_levels": 1,
        "message": "JavaScript demonstrated level is below the role requirement.",
    },
    "ALGORITHMS_GAP": {
        "skill_name": "algorithms",
        "gap_levels": 1,
        "message": "Algorithmic problem-solving needs stronger verified evidence.",
    },
    "EDGE_CASES_GAP": {
        "skill_name": "python",
        "gap_levels": 1,
        "message": "Edge-case handling in practical challenges fell short.",
    },
    "PROJECT_NEEDS_LIVE_CHECK": {
        "skill_name": "project_verification",
        "gap_levels": 1,
        "message": "Project walkthrough scored low on fresh-input prediction; retake or schedule live verification.",
    },
    "MISSING_DATA_STRUCTURES": {
        "skill_name": "data_structures",
        "gap_levels": 2,
        "message": "Core data structures are missing verified evidence.",
    },
    "SYSTEM_DESIGN_GAP": {
        "skill_name": "system_design",
        "gap_levels": 1,
        "message": "System design fundamentals need verified evidence.",
    },
}

# Prerequisite graph for topological ordering (G2, G3)
PREREQUISITES: dict[str, list[str]] = {
    "git": [],
    "python": [],
    "sql": [],
    "javascript": [],
    "data_structures": ["python"],
    "algorithms": ["data_structures"],
    "system_design": ["sql", "algorithms"],
    "project_verification": ["python", "git"],
}

# Offline free-resource catalog with language & data-use tags (G2)
FREE_RESOURCES: dict[str, list[dict[str, Any]]] = {
    "python": [
        {"title": "Python Fundamentals Text Guide", "hours": 6, "language": "en", "data_use": "low", "format": "text"},
        {"title": "पायथन मूल बातें अभ्यास (Python Basics Hindi)", "hours": 6, "language": "hi", "data_use": "low", "format": "text"},
        {"title": "ಪೈಥಾನ್ ಮೂಲಭೂತ ಪಾಠಗಳು (Python Basics Kannada)", "hours": 6, "language": "kn", "data_use": "low", "format": "text"},
        {"title": "Debugging & Edge-Case Katas", "hours": 5, "language": "en", "data_use": "low", "format": "exercises"},
    ],
    "sql": [
        {"title": "SQL Joins, GROUP BY & HAVING Workbook", "hours": 5, "language": "en", "data_use": "low", "format": "text"},
        {"title": "SQL क्वेरी और जॉइन अभ्यास (Hindi)", "hours": 5, "language": "hi", "data_use": "low", "format": "text"},
        {"title": "SQL ಮೂಲಭೂತಗಳು (Kannada)", "hours": 5, "language": "kn", "data_use": "low", "format": "text"},
        {"title": "Indexing & Window Functions Drills", "hours": 6, "language": "en", "data_use": "low", "format": "exercises"},
    ],
    "javascript": [
        {"title": "Modern JS & Async Foundations", "hours": 6, "language": "en", "data_use": "low", "format": "text"},
        {"title": "React State & Hooks Mini-Labs", "hours": 6, "language": "en", "data_use": "medium", "format": "interactive"},
    ],
    "data_structures": [
        {"title": "Lists, Hash Maps, Stacks & Queues", "hours": 7, "language": "en", "data_use": "low", "format": "text"},
        {"title": "Trees & Graph Basics Notes", "hours": 6, "language": "en", "data_use": "low", "format": "text"},
    ],
    "algorithms": [
        {"title": "Binary Search, Two Pointers & Sorting", "hours": 8, "language": "en", "data_use": "low", "format": "exercises"},
        {"title": "BFS, DFS & Topological Sort Practice", "hours": 8, "language": "en", "data_use": "low", "format": "exercises"},
    ],
    "system_design": [
        {"title": "APIs, Caching & Database Scaling Primer", "hours": 8, "language": "en", "data_use": "low", "format": "text"},
    ],
    "git": [
        {"title": "Git Branches, Pull Requests & Conflict Labs", "hours": 4, "language": "en", "data_use": "low", "format": "text"},
    ],
    "project_verification": [
        {"title": "Explain-Your-Code Walkthrough Practice", "hours": 4, "language": "en", "data_use": "low", "format": "exercises"},
    ],
}


def map_rejection_codes_to_gaps(reason_codes: list[str]) -> list[dict[str, Any]]:
    """Map recruiter rejection reason codes into structured skill gaps (A3)."""
    aggregated: dict[str, dict[str, Any]] = {}
    for raw_code in reason_codes:
        code = str(raw_code).strip().upper()
        spec = REJECTION_REASON_MAP.get(code)
        if not spec:
            continue
        skill = spec["skill_name"]
        if skill not in aggregated:
            aggregated[skill] = {
                "skill_name": skill,
                "gap_levels": spec["gap_levels"],
                "reason_codes": [code],
                "message": spec["message"],
            }
        else:
            aggregated[skill]["gap_levels"] = max(aggregated[skill]["gap_levels"], spec["gap_levels"])
            if code not in aggregated[skill]["reason_codes"]:
                aggregated[skill]["reason_codes"].append(code)
    return list(aggregated.values())


def _prerequisite_depth(skill: str, memo: dict[str, int] | None = None) -> int:
    """Compute prerequisite chain depth for topological & multi-year ordering."""
    cache = memo if memo is not None else {}
    if skill in cache:
        return cache[skill]
    prereqs = PREREQUISITES.get(skill, [])
    depth = 0 if not prereqs else 1 + max(_prerequisite_depth(p, cache) for p in prereqs)
    cache[skill] = depth
    return depth


def _order_with_prerequisites(target_skills: list[str]) -> list[str]:
    """Expand missing skills with prerequisites and order by dependency depth."""
    needed: set[str] = set()

    def add_with_prereqs(skill: str) -> None:
        if skill in needed:
            return
        for prereq in PREREQUISITES.get(skill, []):
            add_with_prereqs(prereq)
        needed.add(skill)

    for s in target_skills:
        add_with_prereqs(s.strip().lower())

    depths: dict[str, int] = {}
    return sorted(needed, key=lambda s: (_prerequisite_depth(s, depths), s))


def _pick_resource(skill: str, language: str, max_data_use: str) -> dict[str, Any]:
    """Pick the best free offline-catalog resource honoring language & data budget."""
    data_rank = {"low": 0, "medium": 1, "high": 2}
    allowed_rank = data_rank.get(max_data_use.lower(), 1)
    candidates = FREE_RESOURCES.get(
        skill,
        [{"title": f"{skill.title()} Free Fundamentals Guide", "hours": 5, "language": "en", "data_use": "low", "format": "text"}],
    )
    filtered = [r for r in candidates if data_rank.get(r["data_use"], 0) <= allowed_rank] or candidates
    lang_match = [r for r in filtered if r["language"] == language.lower()]
    return lang_match[0] if lang_match else filtered[0]


def generate_learning_roadmap(
    *,
    gap_skills: list[dict[str, Any]] | None = None,
    rejection_reason_codes: list[str] | None = None,
    language: str = "en",
    data_use: str = "low",
    weekly_hours: float = 6.0,
) -> dict[str, Any]:
    """
    Build a week-by-week roadmap (G2, A4) and multi-year student plan (G3).

    Completing any recommended activity triggers a verification prompt and
    awards **0 points before verification** (G4).
    """
    safe_hours = max(1.0, float(weekly_hours))
    mapped_gaps = map_rejection_codes_to_gaps(rejection_reason_codes or [])

    combined_gap_names: list[str] = []
    for g in (gap_skills or []):
        name = str(g.get("skill_name") or g.get("skill") or "").strip().lower()
        if name and name not in combined_gap_names:
            combined_gap_names.append(name)
    for g in mapped_gaps:
        if g["skill_name"] not in combined_gap_names:
            combined_gap_names.append(g["skill_name"])

    ordered_skills = _order_with_prerequisites(combined_gap_names)

    weeks: list[dict[str, Any]] = []
    current_week = 1
    yearly_buckets: dict[int, list[str]] = {}
    depth_cache: dict[str, int] = {}

    for skill in ordered_skills:
        resource = _pick_resource(skill, language=language, max_data_use=data_use)
        duration_weeks = max(1, math.ceil(resource["hours"] / safe_hours))
        end_week = current_week + duration_weeks - 1
        weeks.append(
            {
                "week_start": current_week,
                "week_end": end_week,
                "skill_name": skill,
                "resource_title": resource["title"],
                "resource_language": resource["language"],
                "data_use": resource["data_use"],
                "estimated_hours": resource["hours"],
                "verification_prompt": f"Complete a verified {skill} adaptive/practical check after studying.",
                "points_before_verification": 0,
            }
        )
        year_num = _prerequisite_depth(skill, depth_cache) + 1
        yearly_buckets.setdefault(year_num, []).append(skill)
        current_week = end_week + 1

    multi_year_plan = [
        {
            "year": year,
            "focus_skills": skills_list,
            "milestone": f"Reach Verified Level {min(4, year + 1)} in {', '.join(skills_list)}.",
        }
        for year, skills_list in sorted(yearly_buckets.items())
    ]

    return {
        "language": language,
        "data_use": data_use,
        "weekly_hours": safe_hours,
        "mapped_rejection_gaps": mapped_gaps,
        "prerequisite_order": ordered_skills,
        "total_weeks": current_week - 1,
        "weekly_plan": weeks,
        "multi_year_plan": multi_year_plan,
        "points_policy": "Recommended activities earn 0 points until verified (PRD rule G4).",
    }
