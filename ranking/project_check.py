"""
Project & Repository Activity Verification Engine (PRD v2: V4, V5).

- V4 Project check: Parses pasted Python code using ``ast``, lists discovered
  functions, safely executes eligible pure functions on fresh inputs, and
  asks the learner to predict outputs and explain what they wrote.
  A low understanding score produces ``"Needs live verification"`` — never
  an accusation.
- V5 Repository activity: Parses pasted ``git log`` text and reports commit
  count, time span, and files touched. Explicitly informational, never decisive,
  and awards 0 points.
"""

from __future__ import annotations

import ast
import json
import re
from datetime import datetime
from typing import Any

from ranking.challenges import run_function_sandboxed, validate_code_safety
from ranking.scoring import (
    CONFIDENCE_GOOD,
    CONFIDENCE_LOW,
    CONFIDENCE_PROVISIONAL,
    STATUS_INVALID,
    STATUS_NEEDS_LIVE,
    STATUS_PROVISIONAL,
    STATUS_VERIFIED,
    score_open_explanation,
)


def _fresh_input_for_arg(arg_name: str, index: int) -> Any:
    """Generate deterministic fresh test inputs inferred cleanly from arg name."""
    lowered = arg_name.lower()
    if any(k in lowered for k in ("nums", "numbers", "values", "scores", "list", "items", "arr")):
        return [2, 5, 3] if index == 0 else [1, 4]
    if any(k in lowered for k in ("text", "str", "name", "word", "sentence", "msg")):
        return "Credentia Demo"
    if any(k in lowered for k in ("tags", "words", "tokens")):
        return ["Py", "py", "SQL"]
    if any(k in lowered for k in ("flag", "enabled", "strict")):
        return True
    if any(k in lowered for k in ("dict", "map", "data", "counts")):
        return {"a": 1, "b": 2}
    return index + 3


def inspect_project_code(source_code: str, skill: str = "python") -> dict[str, Any]:
    """
    Inspect pasted Python project code via ``ast`` (V4).

    Returns discovered functions, safety check result, and fresh-input probes
    ready for output-prediction + own-words explanation.
    """
    if not source_code or not source_code.strip():
        return {
            "valid": False,
            "status": STATUS_INVALID,
            "error": "No source code provided.",
            "functions": [],
            "probes": [],
        }

    is_safe, reason = validate_code_safety(source_code)
    if not is_safe:
        return {
            "valid": False,
            "status": STATUS_NEEDS_LIVE,
            "error": reason,
            "functions": [],
            "probes": [],
            "why": "Code could not be safely executed in sandbox; routed to 'Needs live verification'.",
        }

    tree = ast.parse(source_code)
    functions: list[dict[str, Any]] = []
    probes: list[dict[str, Any]] = []

    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            args = [a.arg for a in node.args.args]
            has_return = any(isinstance(sub, ast.Return) and sub.value is not None for sub in ast.walk(node))
            functions.append(
                {
                    "name": node.name,
                    "args": args,
                    "line_number": node.lineno,
                    "has_return": has_return,
                    "docstring": ast.get_docstring(node) or "",
                }
            )
            if args and has_return and len(probes) < 2:
                fresh_args = [_fresh_input_for_arg(a, idx) for idx, a in enumerate(args)]
                run_res = run_function_sandboxed(source_code, node.name, [fresh_args], timeout_sec=2.0)
                if run_res["ok"] and run_res["results"] and run_res["results"][0].get("ok"):
                    probes.append(
                        {
                            "function_name": node.name,
                            "fresh_args": fresh_args,
                            "expected_output": run_res["results"][0]["output"],
                            "question": f"Predict the return value of `{node.name}({', '.join(repr(x) for x in fresh_args)})` and explain how it works.",
                        }
                    )

    return {
        "valid": True,
        "skill": skill,
        "function_count": len(functions),
        "functions": functions,
        "probes": probes,
        "status": STATUS_PROVISIONAL if functions else STATUS_NEEDS_LIVE,
        "why": (
            f"AST discovered {len(functions)} function(s) and generated {len(probes)} fresh-input verification probe(s)."
            if functions
            else "No Python functions found; live walkthrough recommended."
        ),
    }


def verify_project_submission(
    *,
    source_code: str,
    predictions: list[dict[str, Any]],
    explanation: str,
    skill: str = "python",
) -> dict[str, Any]:
    """
    Finalize V4 project verification from fresh-input predictions + explanation.

    Each item in ``predictions``: ``{"function_name": ..., "predicted_output": ...}``.
    Low score produces ``"Needs live verification"`` (never an accusation).
    """
    inspection = inspect_project_code(source_code, skill=skill)
    if not inspection["valid"]:
        return {
            "status": inspection["status"],
            "confidence": CONFIDENCE_LOW,
            "score": 0.0,
            "why": inspection.get("why") or inspection.get("error"),
            "function_count": 0,
        }

    probes = inspection["probes"]
    pred_map = {p.get("function_name"): p.get("predicted_output") for p in predictions}

    matched_preds = 0
    for probe in probes:
        fn_name = probe["function_name"]
        expected = probe["expected_output"]
        given = pred_map.get(fn_name)
        if isinstance(given, str) and not isinstance(expected, str):
            try:
                given = json.loads(given)
            except json.JSONDecodeError:
                given = given.strip()
        if given == expected:
            matched_preds += 1

    pred_score = (matched_preds / len(probes)) if probes else 0.0
    expl_score, matched_concepts = score_open_explanation(skill, explanation)
    combined = round((0.6 * pred_score) + (0.4 * expl_score), 4) if probes else round(expl_score, 4)

    if combined >= 0.72 and (not probes or matched_preds == len(probes)):
        status = STATUS_VERIFIED
        confidence = CONFIDENCE_GOOD
    elif combined >= 0.45:
        status = STATUS_PROVISIONAL
        confidence = CONFIDENCE_PROVISIONAL
    else:
        status = STATUS_NEEDS_LIVE
        confidence = CONFIDENCE_LOW

    return {
        "status": status,
        "confidence": confidence,
        "score": combined,
        "function_count": inspection["function_count"],
        "probes_total": len(probes),
        "probes_matched": matched_preds,
        "explanation_score": expl_score,
        "matched_concepts": matched_concepts,
        "why": (
            f"Project status '{status}' ({confidence}): matched {matched_preds}/{len(probes)} fresh-input prediction(s) "
            f"and {len(matched_concepts)} rubric concept(s) in explanation."
            + (" Low score routes to live verification, not an accusation." if status == STATUS_NEEDS_LIVE else "")
        ),
    }


_COMMIT_RE = re.compile(r"^\s*commit\s+([0-9a-f]{7,40})\b", re.IGNORECASE)
_DATE_RE = re.compile(r"^\s*Date:\s*(.+)$", re.IGNORECASE)
_STAT_FILE_RE = re.compile(r"^\s*([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)\s*\|\s*\d+")
_NAME_STATUS_RE = re.compile(r"^[AMDRC]\t(.+)$")


def _parse_git_date(raw: str) -> datetime | None:
    """Best-effort parser for common ``git log`` date formats."""
    cleaned = raw.strip()
    formats = (
        "%a %b %d %H:%M:%S %Y %z",
        "%Y-%m-%d %H:%M:%S %z",
        "%Y-%m-%d",
        "%Y-%m-%dT%H:%M:%SZ",
    )
    for fmt in formats:
        try:
            return datetime.strptime(cleaned, fmt)
        except ValueError:
            continue
    return None


def analyze_git_log(git_log_text: str) -> dict[str, Any]:
    """
    Parse pasted ``git log`` output (PRD v2: V5).

    Always informational only — never decisive and awards 0 points.
    """
    text = git_log_text or ""
    commits: list[str] = []
    dates: list[datetime] = []
    files_touched: set[str] = set()

    for line in text.splitlines():
        m_commit = _COMMIT_RE.match(line)
        if m_commit:
            commits.append(m_commit.group(1))
            continue

        m_date = _DATE_RE.match(line)
        if m_date:
            parsed = _parse_git_date(m_date.group(1))
            if parsed is not None:
                dates.append(parsed)
            continue

        m_stat = _STAT_FILE_RE.match(line)
        if m_stat:
            files_touched.add(m_stat.group(1).strip())
            continue

        m_ns = _NAME_STATUS_RE.match(line)
        if m_ns:
            files_touched.add(m_ns.group(1).strip())

    span_days = 0
    if len(dates) >= 2:
        span_days = max(0, (max(dates) - min(dates)).days)

    return {
        "commit_count": len(commits),
        "time_span_days": span_days,
        "files_touched_count": len(files_touched),
        "files_touched": sorted(files_touched),
        "informational_only": True,
        "decisive": False,
        "points_awarded": 0,
        "why": (
            f"Found {len(commits)} commit(s) across {span_days} day(s) touching "
            f"{len(files_touched)} file(s). Informational only — never decisive and earns 0 points."
        ),
    }
