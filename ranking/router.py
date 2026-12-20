"""
FastAPI router for the Ranking & AI Engines module (Developer 2).

Mounted at ``/api/v1/ranking`` in ``backend/main.py``.
All responses use the unified ``{ success, message, data, error }`` envelope
documented in ``docs/API_CONTRACTS.md``.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.schemas import APIResponse, error_response, success_response
from ranking.adaptive import start_session, submit_answer, summarize_session
from ranking.challenges import (
    evaluate_challenge_submission,
    evaluate_understanding_check,
    list_challenges,
)
from ranking.mock_data import SAMPLE_JOBS
from ranking.project_check import analyze_git_log, inspect_project_code, verify_project_submission
from ranking.schemas import (
    AdaptiveAnswerRequest,
    AdaptiveStartRequest,
    ChallengeEvaluateRequest,
    GitLogRequest,
    MatchRequest,
    PointEventCreate,
    ProjectCheckRequest,
    ResumeRequest,
    RoadmapRequest,
)
from ranking.scoring import score_skill_evidence
from ranking.selftest import run_all_probes
from ranking.service import (
    apply_assessment_outcome,
    build_resume_for_user,
    build_roadmap_for_user,
    get_leaderboard_data,
    get_user_points_detail,
    get_user_summary,
    record_point_event,
    run_job_matching,
)

router = APIRouter()


def _not_found(message: str, details: str) -> JSONResponse:
    return JSONResponse(
        status_code=404,
        content=error_response(message=message, code="RESOURCE_NOT_FOUND", details=details),
    )


def _bad_request(message: str, details: str) -> JSONResponse:
    return JSONResponse(
        status_code=400,
        content=error_response(message=message, code="BAD_REQUEST", details=details),
    )


@router.get("/status", response_model=APIResponse)
def module_status() -> dict:
    """Verify the Ranking module router is mounted and reachable."""
    return success_response(
        message="Ranking & AI engines module ready.",
        data={
            "module": "ranking",
            "owner": "Developer 2",
            "prefix": "/api/v1/ranking",
            "engines": [
                "scoring",
                "adaptive",
                "challenges",
                "project_check",
                "points",
                "matching",
                "resume",
                "feedback",
                "selftest",
            ],
        },
    )


@router.get("/leaderboard", response_model=APIResponse)
def leaderboard(
    board: str = Query(default="student", pattern="^(student|professional)$"),
    goal_role: str | None = Query(default=None),
    skill: str | None = Query(default=None),
    language: str | None = Query(default=None),
    include_cohort_peers: bool = Query(default=True),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    """Return separate blind student/professional leaderboards labelled 'within the cohort' (P6-P8)."""
    data = get_leaderboard_data(
        db,
        board=board,
        goal_role=goal_role,
        skill=skill,
        language=language,
        include_cohort_peers=include_cohort_peers,
        page=page,
        page_size=page_size,
    )
    return success_response(
        message=f"{board.title()} leaderboard retrieved successfully (within the cohort).",
        data=data,
    )


@router.get("/points/{user_id}", response_model=APIResponse)
def user_points(user_id: str, db: Session = Depends(get_db)):
    """Return full 'why these points' breakdown and cohort rank for a user (P1-P8)."""
    detail = get_user_points_detail(db, user_id)
    if not detail:
        return _not_found(
            "Member ranking record not found.",
            f"No ranking record exists for user_id {user_id}.",
        )
    return success_response(message="Points breakdown retrieved successfully.", data=detail)


@router.get("/summary/{user_id}", response_model=APIResponse)
def user_summary(user_id: str, db: Session = Depends(get_db)):
    """Lightweight blind integration summary for Dev 3 (professional) & Dev 4 (recruitment)."""
    summary = get_user_summary(db, user_id)
    if not summary:
        return _not_found(
            "Member summary not found.",
            f"No ranking summary exists for user_id {user_id}.",
        )
    return success_response(message="Blind ranking summary retrieved successfully.", data=summary)


@router.post("/events", response_model=APIResponse, status_code=201)
def create_point_event(payload: PointEventCreate, db: Session = Depends(get_db)):
    """Record a points/evidence event and recalculate with anti-gaming caps (P1-P5)."""
    try:
        result = record_point_event(
            db,
            user_id=payload.user_id,
            event_type=payload.event_type,
            skill_name=payload.skill_name,
            title=payload.title,
            status=payload.status,
            confidence=payload.confidence,
            target_user_id=payload.target_user_id,
            source_ref=payload.source_ref,
            event_date=payload.event_date,
        )
    except LookupError as exc:
        return _not_found("User not found.", str(exc))
    return success_response(
        message="Event recorded and points recalculated.",
        data=result,
    )


@router.get("/jobs", response_model=APIResponse)
def list_sample_jobs() -> dict:
    """List demo kit job postings for blind matching and verified resume previews."""
    return success_response(message="Sample jobs retrieved successfully.", data=SAMPLE_JOBS)


@router.post("/match", response_model=APIResponse)
def match_candidates(payload: MatchRequest, db: Session = Depends(get_db)) -> dict:
    """Blind candidate-to-job matching on proven skill levels only (G1, I2, I3)."""
    req_list = [r.model_dump() for r in payload.required_skills] if payload.required_skills else None
    result = run_job_matching(
        db,
        job_id=payload.job_id,
        title=payload.title,
        required_skills=req_list,
        include_cohort_peers=payload.include_cohort_peers,
    )
    return success_response(
        message="Blind candidate matching completed.",
        data=result,
    )


@router.post("/resume", response_model=APIResponse)
def assemble_resume(payload: ResumeRequest, db: Session = Depends(get_db)):
    """Assemble a verified-only template resume JSON for review before sending (A2)."""
    resume = build_resume_for_user(db, user_id=payload.user_id, job_id=payload.job_id)
    if not resume:
        return _not_found(
            "Member not found.",
            f"No ranking record exists for user_id {payload.user_id}.",
        )
    return success_response(message="Verified-only resume assembled.", data=resume)


@router.post("/feedback-roadmap", response_model=APIResponse)
def feedback_roadmap(payload: RoadmapRequest, db: Session = Depends(get_db)) -> dict:
    """Map rejection codes and skill gaps into a week-by-week + multi-year roadmap (A3, A4, G2-G4)."""
    roadmap = build_roadmap_for_user(
        db,
        user_id=payload.user_id,
        job_id=payload.job_id,
        rejection_reason_codes=payload.rejection_reason_codes,
        language=payload.language,
        data_use=payload.data_use,
        weekly_hours=payload.weekly_hours,
    )
    return success_response(message="Learning roadmap generated.", data=roadmap)


@router.post("/project-check", response_model=APIResponse)
def project_check(payload: ProjectCheckRequest) -> dict:
    """AST inspect pasted code (V4) and optionally verify fresh-input predictions."""
    if payload.predictions is not None and payload.explanation is not None:
        data = verify_project_submission(
            source_code=payload.source_code,
            predictions=payload.predictions,
            explanation=payload.explanation,
            skill=payload.skill,
        )
        return success_response(message="Project verification evaluated.", data=data)
    data = inspect_project_code(source_code=payload.source_code, skill=payload.skill)
    return success_response(message="Project AST inspection completed.", data=data)


@router.post("/git-log", response_model=APIResponse)
def git_log_check(payload: GitLogRequest) -> dict:
    """Analyze pasted git log text (V5 — informational only, 0 points)."""
    data = analyze_git_log(payload.git_log_text)
    return success_response(message="Repository activity analyzed (informational only).", data=data)


@router.get("/challenges", response_model=APIResponse)
def challenges_list(skill: str | None = Query(default=None)) -> dict:
    """List public practical coding challenges without hidden tests (V2)."""
    return success_response(message="Challenges retrieved successfully.", data=list_challenges(skill))


@router.post("/challenges/evaluate", response_model=APIResponse)
def challenge_evaluate(payload: ChallengeEvaluateRequest, db: Session = Depends(get_db)):
    """Run a submission against 5 hidden tests in sandbox + optional V3 understanding check."""
    try:
        eval_result = evaluate_challenge_submission(payload.challenge_id, payload.source_code)
    except ValueError as exc:
        return _bad_request("Invalid challenge submission.", str(exc))

    understanding_passed: bool | None = None
    if (
        payload.predicted_output is not None
        and payload.explanation is not None
        and eval_result.get("understanding_prompt")
    ):
        prompt_info = eval_result["understanding_prompt"]
        u_check = evaluate_understanding_check(
            skill=eval_result["skill"],
            predicted_output=payload.predicted_output,
            expected_probe_output=prompt_info["expected_probe_output"],
            explanation=payload.explanation,
            expected_concepts=prompt_info["expected_concepts"],
        )
        eval_result["understanding_check"] = u_check
        understanding_passed = u_check["understanding_passed"]

    all_passed = eval_result["passed"] == eval_result["total"] and not eval_result["blocked"]
    score_result = score_skill_evidence(
        skill=eval_result["skill"],
        executed_code_score=eval_result["executed_code_score"],
        open_explanation=payload.explanation,
        understanding_passed=understanding_passed,
        evidence_count=eval_result["passed"],
        is_valid_submission=all_passed,
    )
    eval_result["score_result"] = score_result.to_dict()

    if payload.user_id:
        persistence = apply_assessment_outcome(
            db,
            user_id=payload.user_id,
            skill_name=eval_result["skill"],
            score_result=score_result,
            source_ref=f"challenge:{payload.challenge_id}:lvl{score_result.level}",
            title=f"Coding Challenge {payload.challenge_id} -> Level {score_result.level}",
        )
        if persistence:
            eval_result["skill_update"] = {
                "updated": persistence["updated"],
                "level": persistence["level"],
                "status": persistence["status"],
            }
            eval_result["points_summary"] = persistence["points_summary"]

    return success_response(message="Challenge evaluation completed.", data=eval_result)


@router.post("/adaptive/start", response_model=APIResponse)
def adaptive_start(payload: AdaptiveStartRequest) -> dict:
    """Start an adaptive Rasch test session (3-8 items per skill, V1)."""
    return success_response(
        message="Adaptive Rasch session started.",
        data=start_session(payload.user_id, payload.skill),
    )


@router.post("/adaptive/answer", response_model=APIResponse)
def adaptive_answer(payload: AdaptiveAnswerRequest, db: Session = Depends(get_db)):
    """Submit one adaptive Rasch answer and receive updated theta/SE and next item (V1)."""
    try:
        res = submit_answer(
            payload.session,
            item_id=payload.item_id,
            selected_index=payload.selected_index,
            response_time_sec=payload.response_time_sec,
            pasted=payload.pasted,
        )
    except ValueError as exc:
        return _bad_request("Invalid adaptive answer.", str(exc))
    if res["session"].get("complete"):
        summary = summarize_session(res["session"])
        res["summary"] = summary
        score_result = score_skill_evidence(
            skill=summary["skill"],
            adaptive_score=summary["adaptive_score"],
            standard_error=summary["standard_error"],
            evidence_count=summary["items_answered"],
            response_times_sec=summary["response_times_sec"],
            pasted_flags=summary["pasted_flags"],
        )
        res["score_result"] = score_result.to_dict()
        persistence = apply_assessment_outcome(
            db,
            user_id=summary["user_id"],
            skill_name=summary["skill"],
            score_result=score_result,
            source_ref=f"adaptive:{summary['skill']}:lvl{score_result.level}",
            title=f"Adaptive Assessment ({summary['skill']}) -> Level {score_result.level}",
        )
        if persistence:
            res["skill_update"] = {
                "updated": persistence["updated"],
                "level": persistence["level"],
                "status": persistence["status"],
            }
            res["points_summary"] = persistence["points_summary"]
    return success_response(message="Adaptive answer processed.", data=res)


@router.get("/fairness-probe", response_model=APIResponse)
def fairness_probe() -> dict:
    """Run all automated PRD v2 fairness, anti-gaming, blindness, and engine probes live."""
    report = run_all_probes()
    return success_response(
        message=f"Fairness & rule probes completed: {report['passed_count']}/{report['total_checks']} passed.",
        data=report,
    )
