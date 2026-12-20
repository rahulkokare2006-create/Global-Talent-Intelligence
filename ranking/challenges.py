"""
Practical Coding Challenges & Understanding Check Engine (PRD v2: V2, V3).

- Three challenge categories per skill: ``debug``, ``implement``, ``edge_cases``.
- Each challenge runs against 5 hidden test cases inside an isolated Python
  subprocess with strict AST blocklist checks and a hard wall-clock timeout.
- Production note (PRD Sec 6): swap the local subprocess runner with Pyodide
  or a no-network container before opening to untrusted public users.
- Includes V3 understanding check: predict output of the learner's own fixed
  code on a fresh input + explain in their own words (English, Hindi, Kannada).
"""

from __future__ import annotations

import ast
import json
import subprocess
import sys
from dataclasses import asdict, dataclass
from typing import Any

from ranking.scoring import score_open_explanation

BLOCKED_MODULES = frozenset(
    {
        "os",
        "sys",
        "subprocess",
        "socket",
        "shutil",
        "pathlib",
        "ctypes",
        "urllib",
        "http",
        "requests",
        "ftplib",
        "multiprocessing",
        "threading",
        "signal",
        "importlib",
        "inspect",
        "builtins",
        "pickle",
        "tempfile",
    }
)

BLOCKED_CALLS = frozenset(
    {
        "eval",
        "exec",
        "open",
        "compile",
        "__import__",
        "input",
        "breakpoint",
        "globals",
        "locals",
        "vars",
        "dir",
        "getattr",
        "setattr",
        "delattr",
    }
)

BLOCKED_DUNDER_PREFIX = "__"


@dataclass(frozen=True)
class ChallengeSpec:
    """Practical coding challenge with exactly 5 hidden test cases (V2)."""

    challenge_id: str
    skill: str
    kind: str  # "debug" | "implement" | "edge_cases"
    title: str
    prompt: str
    function_name: str
    starter_code: str
    hidden_tests: list[tuple[list[Any], Any]]  # (args_list, expected_output)
    understanding_probe_args: list[Any]
    understanding_concepts: list[str]

    def public_view(self) -> dict[str, Any]:
        """Expose prompt, starter code, and V3 understanding question WITHOUT leaking hidden tests or expected output."""
        return {
            "challenge_id": self.challenge_id,
            "skill": self.skill,
            "kind": self.kind,
            "title": self.title,
            "prompt": self.prompt,
            "function_name": self.function_name,
            "starter_code": self.starter_code,
            "hidden_test_count": len(self.hidden_tests),
            "understanding_prompt": {
                "question": f"What does `{self.function_name}({', '.join(repr(a) for a in self.understanding_probe_args)})` return with your code, and why does your approach handle edge cases?",
                "probe_args": self.understanding_probe_args,
            },
        }


CHALLENGES: dict[str, ChallengeSpec] = {
    "py-debug-01": ChallengeSpec(
        challenge_id="py-debug-01",
        skill="python",
        kind="debug",
        title="Fix Off-By-One Running Sum",
        prompt="Fix `running_sum(nums)` so it returns the cumulative sum list of the same length as `nums`.",
        function_name="running_sum",
        starter_code=(
            "def running_sum(nums):\n"
            "    out = []\n"
            "    total = 0\n"
            "    for i in range(len(nums) - 1):  # bug here\n"
            "        total += nums[i]\n"
            "        out.append(total)\n"
            "    return out\n"
        ),
        hidden_tests=[
            ([[1, 2, 3]], [1, 3, 6]),
            ([[]], []),
            ([[5]], [5]),
            ([[-1, 1, -1, 1]], [-1, 0, -1, 0]),
            ([[10, 20, 0, 5]], [10, 30, 30, 35]),
        ],
        understanding_probe_args=[[2, -1, 4]],
        understanding_concepts=["loop", "return_value", "edge_case"],
    ),
    "py-impl-01": ChallengeSpec(
        challenge_id="py-impl-01",
        skill="python",
        kind="implement",
        title="Count Unique Normalized Tags",
        prompt="Implement `count_unique_tags(tags)` ignoring leading/trailing spaces, letter case, and blank strings.",
        function_name="count_unique_tags",
        starter_code=(
            "def count_unique_tags(tags):\n"
            "    # Return count of unique non-empty lowercase trimmed strings\n"
            "    pass\n"
        ),
        hidden_tests=[
            ([["Python", " python ", "SQL"]], 2),
            ([[]], 0),
            ([["", "   ", "\t"]], 0),
            ([["a", "A", "a ", " b"]], 2),
            ([["Data", "ML", "ml", "DATA", "sql"]], 3),
        ],
        understanding_probe_args=[["  Py ", "py", "", "Git", "GIT "]],
        understanding_concepts=["loop", "condition", "edge_case", "return_value"],
    ),
    "py-edge-01": ChallengeSpec(
        challenge_id="py-edge-01",
        skill="python",
        kind="edge_cases",
        title="Safe Average Score",
        prompt="Implement `safe_average(values)` returning the mean rounded to 2 decimals, ignoring `None` values, and returning `0.0` when no valid numbers remain.",
        function_name="safe_average",
        starter_code=(
            "def safe_average(values):\n"
            "    # Handle empty lists and None entries safely\n"
            "    pass\n"
        ),
        hidden_tests=[
            ([[10, 20, 30]], 20.0),
            ([[]], 0.0),
            ([[None, None]], 0.0),
            ([[1, None, 2, 4]], 2.33),
            ([[-5, 5, None]], 0.0),
        ],
        understanding_probe_args=[[10, None, 20, 30]],
        understanding_concepts=["condition", "edge_case", "return_value"],
    ),
}


def validate_code_safety(source_code: str) -> tuple[bool, str | None]:
    """Static AST check blocking unsafe imports, builtins, and dunder access."""
    try:
        tree = ast.parse(source_code)
    except SyntaxError as exc:
        return False, f"Syntax error on line {exc.lineno}: {exc.msg}"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root = alias.name.split(".")[0]
                if root in BLOCKED_MODULES:
                    return False, f"Import of blocked module '{root}' is not allowed."
        elif isinstance(node, ast.ImportFrom):
            root = (node.module or "").split(".")[0]
            if root in BLOCKED_MODULES:
                return False, f"Import from blocked module '{root}' is not allowed."
        elif isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in BLOCKED_CALLS:
                return False, f"Call to blocked function '{node.func.id}' is not allowed."
        elif isinstance(node, ast.Attribute):
            if node.attr.startswith(BLOCKED_DUNDER_PREFIX):
                return False, f"Access to dunder attribute '{node.attr}' is not allowed."
        elif isinstance(node, ast.Name):
            if node.id.startswith(BLOCKED_DUNDER_PREFIX) and node.id != "__name__":
                return False, f"Reference to dunder name '{node.id}' is not allowed."

    return True, None


# Tiny isolated runner script executed via `python -I -c ...`
_RUNNER_SCRIPT = r"""
import json, sys

SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bool": bool, "dict": dict,
    "enumerate": enumerate, "float": float, "int": int, "isinstance": isinstance,
    "len": len, "list": list, "max": max, "min": min, "range": range,
    "reversed": reversed, "round": round, "set": set, "sorted": sorted,
    "str": str, "sum": sum, "tuple": tuple, "zip": zip, "ValueError": ValueError,
    "TypeError": TypeError, "ZeroDivisionError": ZeroDivisionError,
}

payload = json.loads(sys.stdin.read())
ns = {"__builtins__": SAFE_BUILTINS}
try:
    exec(payload["code"], ns, ns)
except Exception as exc:
    print(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}", "results": []}))
    sys.exit(0)

fn = ns.get(payload["function_name"])
if not callable(fn):
    print(json.dumps({"ok": False, "error": f"Function '{payload['function_name']}' not found.", "results": []}))
    sys.exit(0)

results = []
for args in payload["cases"]:
    try:
        out = fn(*args)
        results.append({"ok": True, "output": out})
    except Exception as exc:
        results.append({"ok": False, "error": f"{type(exc).__name__}: {exc}"})
print(json.dumps({"ok": True, "error": None, "results": results}))
"""


def run_function_sandboxed(
    source_code: str,
    function_name: str,
    cases_args: list[list[Any]],
    timeout_sec: float = 2.5,
) -> dict[str, Any]:
    """Execute user function on input cases in an isolated subprocess with timeout."""
    is_safe, reason = validate_code_safety(source_code)
    if not is_safe:
        return {"ok": False, "blocked": True, "error": reason, "results": []}

    payload = json.dumps(
        {
            "code": source_code,
            "function_name": function_name,
            "cases": cases_args,
        }
    )
    try:
        proc = subprocess.run(
            [sys.executable, "-I", "-c", _RUNNER_SCRIPT],
            input=payload,
            text=True,
            capture_output=True,
            timeout=timeout_sec,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return {
            "ok": False,
            "blocked": False,
            "error": f"Execution timed out after {timeout_sec:.1f}s.",
            "results": [],
        }

    if proc.returncode != 0 or not proc.stdout.strip():
        return {
            "ok": False,
            "blocked": False,
            "error": (proc.stderr or "Sandbox execution failed.").strip()[:200],
            "results": [],
        }

    try:
        parsed = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {"ok": False, "blocked": False, "error": "Invalid sandbox output.", "results": []}

    parsed["blocked"] = False
    return parsed


def list_challenges(skill: str | None = None) -> list[dict[str, Any]]:
    """Return public challenge views (never exposing hidden test expectations)."""
    specs = CHALLENGES.values()
    if skill:
        key = skill.strip().lower()
        specs = [c for c in specs if c.skill == key]
    return [c.public_view() for c in specs]


def evaluate_challenge_submission(
    challenge_id: str,
    source_code: str,
    timeout_sec: float = 2.5,
) -> dict[str, Any]:
    """Run all 5 hidden tests for a challenge and return pass rate + probe prompt."""
    spec = CHALLENGES.get(challenge_id)
    if not spec:
        raise ValueError(f"Unknown challenge_id '{challenge_id}'.")

    cases_args = [args for args, _ in spec.hidden_tests]
    expected_list = [exp for _, exp in spec.hidden_tests]
    exec_result = run_function_sandboxed(source_code, spec.function_name, cases_args, timeout_sec)

    if not exec_result["ok"]:
        return {
            "challenge_id": spec.challenge_id,
            "skill": spec.skill,
            "kind": spec.kind,
            "passed": 0,
            "total": len(spec.hidden_tests),
            "executed_code_score": 0.0,
            "blocked": exec_result.get("blocked", False),
            "error": exec_result.get("error"),
            "understanding_prompt": None,
        }

    passed = 0
    for idx, res in enumerate(exec_result["results"]):
        if res.get("ok") and res.get("output") == expected_list[idx]:
            passed += 1

    total = len(spec.hidden_tests)
    score = round(passed / total, 4) if total else 0.0

    # V3 understanding check: run learner's OWN code on a fresh probe input.
    probe_result = run_function_sandboxed(
        source_code, spec.function_name, [spec.understanding_probe_args], timeout_sec
    )
    expected_probe_output = None
    if probe_result["ok"] and probe_result["results"] and probe_result["results"][0].get("ok"):
        expected_probe_output = probe_result["results"][0]["output"]

    return {
        "challenge_id": spec.challenge_id,
        "skill": spec.skill,
        "kind": spec.kind,
        "passed": passed,
        "total": total,
        "executed_code_score": score,
        "blocked": False,
        "error": None,
        "understanding_prompt": {
            "question": f"What does `{spec.function_name}({', '.join(repr(a) for a in spec.understanding_probe_args)})` return with your code, and why does your approach handle edge cases?",
            "probe_args": spec.understanding_probe_args,
            "expected_probe_output": expected_probe_output,
            "expected_concepts": spec.understanding_concepts,
        },
    }


def evaluate_understanding_check(
    *,
    skill: str,
    predicted_output: Any,
    expected_probe_output: Any,
    explanation: str,
    expected_concepts: list[str] | None = None,
) -> dict[str, Any]:
    """
    Evaluate PRD v2 V3 understanding check (predict output of own code + explain).
    """
    if isinstance(predicted_output, str) and not isinstance(expected_probe_output, str):
        try:
            parsed_pred = json.loads(predicted_output)
        except json.JSONDecodeError:
            parsed_pred = predicted_output.strip()
    else:
        parsed_pred = predicted_output

    prediction_exact = parsed_pred == expected_probe_output
    rubric_score, matched = score_open_explanation(skill, explanation, expected_concepts)
    combined = round((0.6 * (1.0 if prediction_exact else 0.0)) + (0.4 * rubric_score), 4)
    passed = prediction_exact or combined >= 0.55

    return {
        "prediction_exact": prediction_exact,
        "explanation_score": rubric_score,
        "matched_concepts": matched,
        "combined_score": combined,
        "understanding_passed": passed,
        "why": (
            "Output prediction matched learner's own code."
            if prediction_exact
            else "Output prediction differed from learner's own executed code."
        )
        + f" Explanation rubric matched {len(matched)} concept(s) ({rubric_score * 100:.1f}%).",
    }
