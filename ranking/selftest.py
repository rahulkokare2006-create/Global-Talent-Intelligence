"""
Automated Fairness, Anti-Gaming & Engine Selftest Suite (PRD v2: Sec 7 & 10).

Run from repo root:
    python -m ranking.selftest

Also exposes ``run_all_probes()`` so the FastAPI endpoint
``GET /api/v1/ranking/fairness-probe`` can show live proof in the UI.
"""

from __future__ import annotations

import sys
from typing import Any

from ranking.adaptive import start_session, submit_answer, summarize_session
from ranking.challenges import (
    evaluate_challenge_submission,
    evaluate_understanding_check,
    validate_code_safety,
)
from ranking.feedback import generate_learning_roadmap, map_rejection_codes_to_gaps
from ranking.matching import match_candidate_to_job, rank_candidates_for_job
from ranking.points import (
    PROTECTED_KEYS,
    SKILL_POINTS_CAP,
    calculate_user_points,
    rank_leaderboard,
)
from ranking.project_check import analyze_git_log, inspect_project_code, verify_project_submission
from ranking.resume import assemble_verified_resume
from ranking.scoring import (
    CONFIDENCE_GOOD,
    CONFIDENCE_LOW,
    STATUS_NEEDS_LIVE,
    STATUS_VERIFIED,
    score_open_explanation,
    score_skill_evidence,
)


def _probe(name: str, passed: bool, details: str) -> dict[str, Any]:
    return {"name": name, "passed": bool(passed), "details": details}


def run_all_probes() -> dict[str, Any]:
    """Execute all PRD v2 fairness, anti-gaming, blindness, and engine smoke tests."""
    checks: list[dict[str, Any]] = []

    # 1. Identity-blind fairness probe across scoring, points, and matching (Sec 7)
    score_a = score_skill_evidence(
        skill="python",
        adaptive_score=0.88,
        executed_code_score=1.0,
        open_explanation="We use a loop with a condition and return the result handling empty edge case.",
        evidence_count=4,
        college="IIT Bombay",
        marks=98,
        name="Aarav",
        gender="male",
        country="India",
        language="en",
    )
    score_b = score_skill_evidence(
        skill="python",
        adaptive_score=0.88,
        executed_code_score=1.0,
        open_explanation="We use a loop with a condition and return the result handling empty edge case.",
        evidence_count=4,
        college="Rural Community College",
        marks=55,
        name="Kavya",
        gender="female",
        country="Kenya",
        language="kn",
    )
    checks.append(
        _probe(
            "Fairness probe: identical skill level regardless of identity",
            score_a.level == score_b.level and score_a.raw_score == score_b.raw_score and score_a.status == score_b.status,
            f"A={score_a.level}/{score_a.raw_score} vs B={score_b.level}/{score_b.raw_score}",
        )
    )

    pts_a = calculate_user_points(
        skills=[{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD}],
        events=[{"event_type": "project", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20", "source_ref": "p1"}],
        college="Elite Univ",
        marks=99,
        gender="male",
        language="en",
    )
    pts_b = calculate_user_points(
        skills=[{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD}],
        events=[{"event_type": "project", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20", "source_ref": "p1"}],
        college="No Degree",
        marks=48,
        gender="female",
        language="hi",
    )
    checks.append(
        _probe(
            "Fairness probe: identical points regardless of protected attributes",
            pts_a["total_points"] == pts_b["total_points"] == 600.0,
            f"A={pts_a['total_points']} vs B={pts_b['total_points']} (expected 600.0)",
        )
    )

    # 2. Rule S2: Open answers cap at Level 3; Level 4 requires executed code
    open_only = score_skill_evidence(
        skill="python",
        adaptive_score=0.98,
        open_explanation="First use a helper function with a loop and condition, handle empty edge case, return value in O(n) time complexity.",
        evidence_count=4,
    )
    checks.append(
        _probe(
            "Rule S2: open/adaptive answers without executed code cap at Level 3",
            open_only.level == 3 and open_only.capped_from_level_4 is True,
            f"level={open_only.level}, capped_from_level_4={open_only.capped_from_level_4}",
        )
    )

    # 3. Language parity probe (English vs Hindi vs Kannada concept equivalence)
    s_en, c_en = score_open_explanation("python", "loop condition empty edge case return value")
    s_hi, c_hi = score_open_explanation("python", "लूप शर्त खाली आउटपुट")
    s_kn, c_kn = score_open_explanation("python", "ಲೂಪ್ ಷರತ್ತು ಖಾಲಿ ಫಲಿತಾಂಶ")
    checks.append(
        _probe(
            "Language parity: English/Hindi/Kannada explanations score on shared concepts",
            len(c_en) >= 3 and len(c_hi) >= 3 and len(c_kn) >= 3,
            f"concepts matched: en={len(c_en)} ({s_en:.2f}), hi={len(c_hi)} ({s_hi:.2f}), kn={len(c_kn)} ({s_kn:.2f})",
        )
    )

    # 4. Integrity note check (V10): fast/pasted answers down-weight without accusations
    fast_eval = score_skill_evidence(
        skill="python",
        adaptive_score=0.9,
        executed_code_score=0.9,
        response_times_sec=[1.2, 1.5],
        pasted_flags=[True, True],
    )
    joined_notes = " ".join(fast_eval.integrity["notes"]).lower()
    checks.append(
        _probe(
            "Rule V10: fast/pasted answers down-weight confidence without accusation words",
            fast_eval.confidence == CONFIDENCE_LOW
            and fast_eval.status == STATUS_NEEDS_LIVE
            and "cheat" not in joined_notes
            and "fraud" not in joined_notes,
            f"confidence={fast_eval.confidence}, status={fast_eval.status}",
        )
    )

    # 5. Rule P4: uploads, referrals, posts, unverified claims, git logs earn 0 points
    zero_pts = calculate_user_points(
        skills=[{"skill_name": "sql", "level": 4, "status": STATUS_NEEDS_LIVE, "confidence": CONFIDENCE_LOW}],
        events=[
            {"event_type": "upload", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20"},
            {"event_type": "referral", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20"},
            {"event_type": "post", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20"},
            {"event_type": "unverified_claim", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20"},
            {"event_type": "git_log", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20"},
        ],
    )
    checks.append(
        _probe(
            "Rule P4: unverified items, uploads, referrals, posts, git logs earn 0 points",
            zero_pts["total_points"] == 0.0 and zero_pts["excluded_zero_count"] == 5,
            f"total={zero_pts['total_points']}, excluded_count={zero_pts['excluded_zero_count']}",
        )
    )

    # 6. Rule P1: Skill points cap at 700
    capped = calculate_user_points(
        skills=[
            {"skill_name": "python", "level": 4, "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD},
            {"skill_name": "python", "level": 4, "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD},
        ]
    )
    checks.append(
        _probe(
            "Rule P1: per-skill points capped at 700",
            capped["skill_points"] == SKILL_POINTS_CAP,
            f"skill_points={capped['skill_points']} (cap={SKILL_POINTS_CAP})",
        )
    )

    # 7. Rule P3: Growth bonus max 1 per day
    growth = calculate_user_points(
        events=[
            {"event_type": "growth_bonus", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20", "source_ref": "g1"},
            {"event_type": "growth_bonus", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-20", "source_ref": "g2"},
            {"event_type": "growth_bonus", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-21", "source_ref": "g3"},
        ]
    )
    checks.append(
        _probe(
            "Rule P3: growth bonus capped at 1 per UTC day (+50 each)",
            growth["growth_points"] == 100.0,
            f"growth_points={growth['growth_points']} (expected 100.0 from 2 distinct days)",
        )
    )

    # 8. Rule P5: Mentoring capped at 3 per student per month
    mentoring = calculate_user_points(
        events=[
            {"event_type": "mentoring_session", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": f"2026-12-0{i}", "target_user_id": "stu-1", "source_ref": f"m{i}"}
            for i in range(1, 5)
        ]
        + [
            {"event_type": "experience_note", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-10", "source_ref": "exp1"},
            {"event_type": "referral_hired", "status": STATUS_VERIFIED, "confidence": CONFIDENCE_GOOD, "event_date": "2026-12-11", "source_ref": "rh1"},
        ]
    )
    checks.append(
        _probe(
            "Rule P5: mentoring capped at 3/student/month + experience (+200) + referral_hired (+300)",
            mentoring["professional_points"] == 650.0,
            f"professional_points={mentoring['professional_points']} (expected 150 + 200 + 300 = 650.0)",
        )
    )

    # 9. Rule P6-P8: Blind leaderboard, confidence tie-break, "within the cohort"
    board = rank_leaderboard(
        [
            {
                "user_id": "u1",
                "alias": "echo-1",
                "full_name": "Secret Name A",
                "college": "Secret College A",
                "board": "student",
                "goal_role": "Backend Engineer",
                "language": "en",
                "skills": [{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": "provisional"}],
                "events": [],
            },
            {
                "user_id": "u2",
                "alias": "echo-2",
                "full_name": "Secret Name B",
                "college": "Secret College B",
                "board": "student",
                "goal_role": "Backend Engineer",
                "language": "hi",
                "skills": [{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": "provisional"}],
                "events": [{"event_type": "experience_note", "status": "Invalid", "confidence": "good"}],
            },
            {
                "user_id": "u3",
                "alias": "pulse-3",
                "board": "student",
                "goal_role": "Backend Engineer",
                "language": "en",
                "skills": [{"skill_name": "python", "level": 2, "status": STATUS_VERIFIED, "confidence": "good"}],
                "events": [],
            },
        ],
        board="student",
    )
    # echo-1 & echo-2 have 270 pts (conf 0.6); pulse-3 has 250 pts (conf 1.0)
    leaked = any(k in PROTECTED_KEYS for row in board for k in row.keys())
    checks.append(
        _probe(
            "Rules P6-P8: blind leaderboard strips protected keys and labels 'within the cohort'",
            not leaked and board[0]["cohort_scope"] == "within the cohort" and board[0]["ranked_points"] == 270.0,
            f"top_alias={board[0]['alias']}, leaked_keys={leaked}, rank_label='{board[0]['rank_label']}'",
        )
    )

    # Tie-break test on identical points with different confidence
    tie_board = rank_leaderboard(
        [
            {
                "user_id": "t1",
                "alias": "alpha-low",
                "board": "student",
                "skills": [{"skill_name": "sql", "level": 3, "status": STATUS_VERIFIED, "confidence": "provisional"}],  # 270
                "events": [],
            },
            {
                "user_id": "t2",
                "alias": "zeta-high",
                "board": "student",
                "skills": [{"skill_name": "python", "level": 2, "status": STATUS_VERIFIED, "confidence": "good"}, {"skill_name": "sql", "level": 0, "status": STATUS_VERIFIED, "confidence": "good"}],  # 250
                "events": [],
            },
        ]
    )
    # Test exact tie: 150 (level 2 * 0.6) vs 150 (project * 1.0)
    exact_tie = rank_leaderboard(
        [
            {
                "user_id": "x1",
                "alias": "a-provisional",
                "board": "student",
                "skills": [{"skill_name": "python", "level": 2, "status": STATUS_VERIFIED, "confidence": "provisional"}],  # 150, conf 0.6
                "events": [],
            },
            {
                "user_id": "x2",
                "alias": "z-good",
                "board": "student",
                "skills": [],
                "events": [{"event_type": "project", "status": STATUS_VERIFIED, "confidence": "good", "event_date": "2026-12-20"}],  # 150, conf 1.0
            },
        ]
    )
    checks.append(
        _probe(
            "Rule P7: exact point ties break on higher confidence",
            exact_tie[0]["alias"] == "z-good" and exact_tie[0]["average_confidence"] > exact_tie[1]["average_confidence"],
            f"winner={exact_tie[0]['alias']} (conf {exact_tie[0]['average_confidence']}) over {exact_tie[1]['alias']} (conf {exact_tie[1]['average_confidence']})",
        )
    )

    # 10. Adaptive Rasch smoke test (V1)
    started = start_session("test-user", "python")
    state = started["session"]
    next_item = started["next_item"]
    steps = 0
    while next_item is not None and steps < 8:
        res = submit_answer(state, next_item["item_id"], selected_index=1, response_time_sec=6.0)
        state = res["session"]
        next_item = res["next_item"]
        steps += 1
    summary = summarize_session(state)
    checks.append(
        _probe(
            "Engine V1: adaptive Rasch session runs 3-8 items and produces theta/score",
            3 <= summary["items_answered"] <= 8 and 0.0 <= summary["adaptive_score"] <= 1.0,
            f"items={summary['items_answered']}, theta={summary['theta']}, score={summary['adaptive_score']}",
        )
    )

    # 11. Sandbox safety + practical challenge test (V2, V3)
    unsafe_ok, unsafe_msg = validate_code_safety("import os\ndef f(x): return os.listdir('.')")
    debug_res = evaluate_challenge_submission(
        "py-debug-01",
        "def running_sum(nums):\n    out = []\n    total = 0\n    for n in nums:\n        total += n\n        out.append(total)\n    return out\n",
    )
    ucheck = evaluate_understanding_check(
        skill="python",
        predicted_output=debug_res["understanding_prompt"]["expected_probe_output"],
        expected_probe_output=debug_res["understanding_prompt"]["expected_probe_output"],
        explanation="The loop adds each item and returns the running total list, handling empty edge case.",
        expected_concepts=debug_res["understanding_prompt"]["expected_concepts"],
    )
    checks.append(
        _probe(
            "Engines V2/V3: sandbox blocks unsafe imports and runs 5 hidden tests + understanding check",
            (not unsafe_ok) and debug_res["passed"] == 5 and debug_res["total"] == 5 and ucheck["understanding_passed"],
            f"unsafe_blocked={not unsafe_ok} ({unsafe_msg}), passed={debug_res['passed']}/{debug_res['total']}, understanding={ucheck['understanding_passed']}",
        )
    )

    # 12. Project AST check + git log check (V4, V5)
    sample_proj = "def add_scores(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total\n"
    inspected = inspect_project_code(sample_proj)
    proj_ver = verify_project_submission(
        source_code=sample_proj,
        predictions=[{"function_name": "add_scores", "predicted_output": 10}],
        explanation="This function loops through nums and returns the sum value handling empty lists.",
    )
    git_res = analyze_git_log(
        "commit abcdef1234567\nAuthor: Demo <d@local>\nDate: 2026-12-01\n\nranking/points.py | 12 ++++\n"
        "commit 1234567abcdef\nAuthor: Demo <d@local>\nDate: 2026-12-05\n\nranking/router.py | 20 ++++\n"
    )
    checks.append(
        _probe(
            "Engines V4/V5: AST project check verifies fresh input; git log is informational (0 pts)",
            inspected["function_count"] == 1
            and proj_ver["status"] in (STATUS_VERIFIED, "Provisional")
            and git_res["commit_count"] == 2
            and git_res["points_awarded"] == 0
            and git_res["decisive"] is False,
            f"project={proj_ver['status']}, commits={git_res['commit_count']}, span={git_res['time_span_days']}d, git_pts={git_res['points_awarded']}",
        )
    )

    # 13. Blind matching + claimed-not-demonstrated (G1, I2, I3)
    job = {
        "job_id": "job-be-1",
        "title": "Backend Engineer",
        "required_skills": [
            {"skill_name": "python", "min_level": 3, "weight": 2.0},
            {"skill_name": "sql", "min_level": 2, "weight": 1.0},
        ],
    }
    match_a = match_candidate_to_job(
        candidate={
            "user_id": "c1",
            "alias": "nova-1",
            "college": "Top Univ",
            "marks": 95,
            "skills": [{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": "good"}],
            "claimed_skills": ["sql", "docker"],
        },
        job=job,
    )
    match_b = match_candidate_to_job(
        candidate={
            "user_id": "c2",
            "alias": "nova-2",
            "college": "Other",
            "marks": 60,
            "skills": [{"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": "good"}],
            "claimed_skills": ["sql", "docker"],
        },
        job=job,
    )
    match_leaked = any(k in PROTECTED_KEYS for k in match_a.keys())
    checks.append(
        _probe(
            "Engines G1/I2/I3: blind matching identical across identity & separates claimed skills",
            match_a["match_percentage"] == match_b["match_percentage"]
            and not match_leaked
            and "docker" in match_a["claimed_but_not_demonstrated"]
            and "sql" in match_a["claimed_but_not_demonstrated"],
            f"match={match_a['match_percentage']}%, claimed_not_demo={match_a['claimed_but_not_demonstrated']}, leaked={match_leaked}",
        )
    )

    # 14. Verified-only resume assembly (A2)
    resume = assemble_verified_resume(
        alias="nova-1",
        goal_role="Backend Engineer",
        skills=[
            {"skill_name": "python", "level": 3, "status": STATUS_VERIFIED, "confidence": "good"},
            {"skill_name": "rust", "level": 4, "status": STATUS_NEEDS_LIVE, "confidence": "low"},
        ],
        projects=[{"title": "API Lab", "status": STATUS_VERIFIED}, {"title": "Unverified Draft", "status": STATUS_NEEDS_LIVE}],
        certificates=[{"title": "SQL Cert", "status": STATUS_VERIFIED}],
        unverified_claims=["kubernetes"],
        college="Must Never Appear",
        marks=99,
        target_job=job,
    )
    checks.append(
        _probe(
            "Engine A2: resume includes verified evidence only and omits unverified/protected items",
            len(resume["sections"]["skills"]) == 1
            and len(resume["sections"]["projects"]) == 1
            and resume["omitted_unverified_count"] == 3
            and "college" not in resume,
            f"skills={len(resume['sections']['skills'])}, omitted={resume['omitted_unverified_count']}",
        )
    )

    # 15. Rejection feedback -> gaps -> roadmap (A3, A4, G2, G3, G4)
    gaps = map_rejection_codes_to_gaps(["SQL_BELOW_LEVEL", "ALGORITHMS_GAP"])
    roadmap = generate_learning_roadmap(
        rejection_reason_codes=["SQL_BELOW_LEVEL", "ALGORITHMS_GAP"],
        language="hi",
        data_use="low",
        weekly_hours=6.0,
    )
    checks.append(
        _probe(
            "Engines A3/A4/G2-G4: rejection codes map to prerequisite-ordered roadmap with 0 pts before verification",
            len(gaps) == 2
            and roadmap["prerequisite_order"].index("python") < roadmap["prerequisite_order"].index("algorithms")
            and all(w["points_before_verification"] == 0 for w in roadmap["weekly_plan"]),
            f"order={roadmap['prerequisite_order']}, total_weeks={roadmap['total_weeks']}",
        )
    )

    # Touch unused imports check sanity
    _ = (rank_candidates_for_job, tie_board)

    passed_count = sum(1 for c in checks if c["passed"])
    return {
        "all_passed": passed_count == len(checks),
        "passed_count": passed_count,
        "total_checks": len(checks),
        "checks": checks,
    }


def main() -> int:
    report = run_all_probes()
    print(f"\nCredentia Ranking & AI Engines Selftest: {report['passed_count']}/{report['total_checks']} passed\n")
    for check in report["checks"]:
        badge = "PASS" if check["passed"] else "FAIL"
        print(f"  [{badge}] {check['name']}")
        print(f"         -> {check['details']}")
    print()
    return 0 if report["all_passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
