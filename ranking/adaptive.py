"""
Adaptive Rasch (1PL IRT) Skill Assessment Engine (PRD v2: V1).

Features:
- Per-learner deterministic item variants (via SHA-256 hash of user_id + item_id)
  so two learners get distinct parameter variants while staying reproducible.
- Adaptive selection picks the unanswered item whose difficulty ``b`` is closest
  to the learner's current ability estimate ``theta`` (maximises Rasch information).
- Runs 3 to 8 items per skill with early stopping when standard error shrinks.
- Zero external APIs or internet access required.
"""

from __future__ import annotations

import hashlib
import math
from dataclasses import asdict, dataclass
from typing import Any

MIN_ITEMS = 3
MAX_ITEMS = 8
EARLY_STOP_SE = 0.48


@dataclass(frozen=True)
class RaschItem:
    """Single item in the offline adaptive skill bank."""

    item_id: str
    skill: str
    difficulty: float  # logit scale, roughly -2.0 (easy) to +2.0 (hard)
    prompt_template: str
    options: list[str]
    correct_index: int
    variant_seed_values: list[str]
    concept: str

    def render_for_learner(self, user_id: str) -> dict[str, Any]:
        """Deterministically pick a per-learner variant label/value."""
        digest = hashlib.sha256(f"{user_id}:{self.skill}:{self.item_id}".encode("utf-8")).hexdigest()
        variant_idx = int(digest[:8], 16) % len(self.variant_seed_values)
        variant_val = self.variant_seed_values[variant_idx]
        variant_id = f"{self.item_id}-v{variant_idx + 1}"
        return {
            "item_id": self.item_id,
            "variant_id": variant_id,
            "skill": self.skill,
            "difficulty": self.difficulty,
            "concept": self.concept,
            "prompt": self.prompt_template.format(v=variant_val),
            "options": self.options,
        }


# Offline item bank (8 items per core skill so max_items=8 always works cleanly).
ITEM_BANK: dict[str, list[RaschItem]] = {
    "python": [
        RaschItem("py-1", "python", -1.6, "In Python, which keyword starts a function definition for task '{v}'?", ["func", "def", "fn", "lambda"], 1, ["alpha", "beta", "gamma"], "decomposition"),
        RaschItem("py-2", "python", -1.1, "What is the output of len([{v}, {v}, {v}])?", ["1", "2", "3", "Error"], 2, ["1", "4", "7"], "return_value"),
        RaschItem("py-3", "python", -0.6, "Which structure gives O(1) average lookup for key '{v}'?", ["list", "tuple", "dict", "str"], 2, ["user", "token", "node"], "complexity"),
        RaschItem("py-4", "python", -0.1, "What does list comprehension [x for x in [{v}, 0, 2] if x] do?", ["Sorts items", "Removes falsy items like 0", "Doubles items", "Reverses list"], 1, ["1", "3", "5"], "condition"),
        RaschItem("py-5", "python", 0.4, "Why can mutable default arguments like def f(items=[]): cause bugs in '{v}'?", ["Syntax error", "Same list is reused across calls", "Tuple immutability", "Slower GC"], 1, ["cache", "batch", "queue"], "edge_case"),
        RaschItem("py-6", "python", 0.9, "What is the time complexity of checking `x in s` when s is a Python set of size {v}?", ["O(n)", "O(log n)", "O(1) average", "O(n^2)"], 2, ["1000", "5000", "10000"], "complexity"),
        RaschItem("py-7", "python", 1.4, "In Python generators used for '{v}', what advantage does `yield` provide over returning a list?", ["Runs in parallel threads", "Produces items lazily with O(1) extra memory", "Auto-caches all results", "Skips exceptions"], 1, ["logs", "rows", "events"], "complexity"),
        RaschItem("py-8", "python", 1.9, "When wrapping a function '{v}' with a decorator, why use `@functools.wraps(fn)`?", ["Faster bytecode", "Preserves __name__, __doc__, and metadata", "Enables async execution", "Freezes globals"], 1, ["retry", "audit", "guard"], "decomposition"),
    ],
    "sql": [
        RaschItem("sql-1", "sql", -1.6, "Which SQL clause filters rows BEFORE grouping for table '{v}'?", ["HAVING", "WHERE", "ORDER BY", "LIMIT"], 1, ["orders", "events", "scores"], "data_query"),
        RaschItem("sql-2", "sql", -1.0, "Which JOIN returns all rows from '{v}' even when no matching row exists on the right?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], 1, ["users", "candidates", "jobs"], "data_query"),
        RaschItem("sql-3", "sql", -0.5, "Which aggregate removes duplicate '{v}' values inside COUNT?", ["COUNT(DISTINCT {v})", "COUNT(UNIQUE {v})", "SUM({v})", "GROUP({v})"], 0, ["user_id", "skill", "email"], "edge_case"),
        RaschItem("sql-4", "sql", 0.0, "What does HAVING filter in a query grouped by '{v}'?", ["Raw rows", "Aggregated groups", "Index pages", "Column types"], 1, ["role", "skill", "cohort"], "data_query"),
        RaschItem("sql-5", "sql", 0.5, "What happens if you compare a column to NULL using `= NULL` in '{v}'?", ["Matches all NULLs", "Returns UNKNOWN (no rows)", "Throws division error", "Matches empty string"], 1, ["score", "status", "alias"], "edge_case"),
        RaschItem("sql-6", "sql", 1.0, "When adding a composite index `(a, b)` on '{v}', which predicate benefits most?", ["WHERE b = 1 only", "WHERE a = 1 AND b = 2", "WHERE LOWER(b) = 'x'", "WHERE a LIKE '%x'"], 1, ["ledger", "metrics", "jobs"], "complexity"),
        RaschItem("sql-7", "sql", 1.5, "Which window function ranks rows without leaving gaps on ties in '{v}'?", ["ROW_NUMBER()", "RANK()", "DENSE_RANK()", "LAG()"], 2, ["points", "levels", "scores"], "return_value"),
        RaschItem("sql-8", "sql", 1.9, "Why can a correlated subquery on '{v}' hurt performance vs. a JOIN/CTE?", ["Locks whole database", "May re-execute once per outer row", "Disables primary keys", "Always sorts twice"], 1, ["applications", "skills", "evidence"], "complexity"),
    ],
    "javascript": [
        RaschItem("js-1", "javascript", -1.5, "Which keyword declares a block-scoped constant named '{v}'?", ["var", "let", "const", "static"], 2, ["apiUrl", "token", "limit"], "state_handling"),
        RaschItem("js-2", "javascript", -1.0, "What does `Array.prototype.map` return on '{v}'?", ["Same mutated array", "A new transformed array", "A single number", "undefined"], 1, ["items", "scores", "rows"], "return_value"),
        RaschItem("js-3", "javascript", -0.5, "Which operator checks both value and type equality for '{v}'?", ["==", "===", "=", "!="], 1, ["status", "count", "level"], "condition"),
        RaschItem("js-4", "javascript", 0.0, "What happens when `async function {v}()` returns `42`?", ["Returns raw 42", "Returns a Promise resolving to 42", "Throws TypeError", "Blocks event loop"], 1, ["loadData", "fetchRank", "verify"], "state_handling"),
        RaschItem("js-5", "javascript", 0.5, "Why should React state updates on '{v}' avoid mutating arrays in place?", ["Syntax restriction", "Shallow reference checks may skip re-renders", "Breaks JSON", "Disables CSS"], 1, ["skills", "filters", "events"], "state_handling"),
        RaschItem("js-6", "javascript", 1.0, "What does `Promise.all([a, b])` do if promise '{v}' rejects?", ["Waits and returns nulls", "Rejects immediately with that reason", "Retries 3 times", "Ignores error"], 1, ["a", "b", "c"], "edge_case"),
        RaschItem("js-7", "javascript", 1.5, "In JavaScript's event loop for '{v}', which queue runs before macrotasks like setTimeout?", ["Microtask queue (Promise callbacks)", "Render queue", "Disk I/O queue", "Worker queue"], 0, ["ui", "api", "sync"], "complexity"),
        RaschItem("js-8", "javascript", 1.9, "Why can a stale closure occur inside a `useEffect` reading '{v}'?", ["Effect runs before parse", "Callback captures value from an earlier render scope", "Variables are hoisted to window", "Garbage collector clears props"], 1, ["activeUser", "board", "query"], "edge_case"),
    ],
    "algorithms": [
        RaschItem("alg-1", "algorithms", -1.5, "What is the time complexity of scanning an unsorted array of '{v}' items once?", ["O(1)", "O(log n)", "O(n)", "O(n^2)"], 2, ["scores", "users", "jobs"], "complexity"),
        RaschItem("alg-2", "algorithms", -1.0, "Which prerequisite must hold for binary search on '{v}'?", ["Distinct values", "Sorted order", "Even length", "Positive numbers"], 1, ["ranks", "ids", "timestamps"], "condition"),
        RaschItem("alg-3", "algorithms", -0.5, "Which data structure powers BFS shortest-path traversal over '{v}'?", ["Stack", "Queue", "Heap", "Set only"], 1, ["prereqs", "skills", "nodes"], "decomposition"),
        RaschItem("alg-4", "algorithms", 0.0, "What is the time complexity of binary search on '{v}' sorted items?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], 1, ["1000", "10000", "100000"], "complexity"),
        RaschItem("alg-5", "algorithms", 0.6, "Why use a hash map when checking duplicates in '{v}'?", ["Uses zero memory", "Turns O(n^2) nested scan into O(n) average", "Keeps list sorted", "Prevents collisions"], 1, ["commits", "aliases", "events"], "complexity"),
        RaschItem("alg-6", "algorithms", 1.1, "Which problem requires topological sort on skill graph '{v}'?", ["Finding max element", "Ordering prerequisites without cycles", "Shuffling items", "Counting nulls"], 1, ["roadmap", "courses", "modules"], "decomposition"),
        RaschItem("alg-7", "algorithms", 1.6, "What condition signals a valid dynamic programming substructure for '{v}'?", ["Random inputs", "Overlapping subproblems and optimal substructure", "Fixed array size", "Prime weights"], 1, ["matching", "budget", "path"], "decomposition"),
        RaschItem("alg-8", "algorithms", 2.0, "What is the worst-case time complexity of quicksort without balanced pivot on '{v}'?", ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"], 2, ["sorted_ids", "ranks", "events"], "edge_case"),
    ],
}


def rasch_probability(theta: float, difficulty: float) -> float:
    """1PL Rasch probability of a correct answer given ability theta and difficulty b."""
    diff = max(-10.0, min(10.0, theta - difficulty))
    return 1.0 / (1.0 + math.exp(-diff))


def _update_theta_and_se(responses: list[tuple[float, bool]]) -> tuple[float, float]:
    """
    Estimate ability ``theta`` via damped Newton-Raphson MLE with a mild
    Gaussian prior (MAP, N(0, 2^2)) so all-correct or all-wrong sequences
    remain finite and well-behaved.
    """
    theta = 0.0
    prior_var = 4.0  # sigma = 2.0

    for _ in range(12):
        grad = -theta / prior_var
        info = 1.0 / prior_var
        for difficulty, is_correct in responses:
            p = rasch_probability(theta, difficulty)
            y = 1.0 if is_correct else 0.0
            grad += y - p
            info += p * (1.0 - p)
        step = grad / info if info > 1e-9 else 0.0
        theta = max(-3.0, min(3.0, theta + step))
        if abs(step) < 1e-4:
            break

    total_info = 1.0 / prior_var
    for difficulty, _ in responses:
        p = rasch_probability(theta, difficulty)
        total_info += p * (1.0 - p)
    se = 1.0 / math.sqrt(max(total_info, 1e-9))
    return round(theta, 4), round(se, 4)


def theta_to_normalized_score(theta: float) -> float:
    """Map Rasch theta in [-3.0, +3.0] monotonically to [0.0, 1.0]."""
    return round(1.0 / (1.0 + math.exp(-theta * 0.95)), 4)


def get_skill_items(skill: str) -> list[RaschItem]:
    """Return available Rasch items for a skill (falls back to python/algorithms)."""
    key = skill.strip().lower().replace(" ", "_")
    return ITEM_BANK.get(key, ITEM_BANK["algorithms"])


@dataclass
class AdaptiveSessionState:
    """Serializable state for an adaptive Rasch test session (3-8 items)."""

    user_id: str
    skill: str
    answered: list[dict[str, Any]]
    theta: float = 0.0
    standard_error: float = 2.0
    complete: bool = False
    stop_reason: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            **asdict(self),
            "normalized_score": theta_to_normalized_score(self.theta),
            "items_answered": len(self.answered),
            "min_items": MIN_ITEMS,
            "max_items": MAX_ITEMS,
        }


def start_session(user_id: str, skill: str) -> dict[str, Any]:
    """Start a new adaptive session and return the first learner-specific item."""
    state = AdaptiveSessionState(user_id=user_id, skill=skill.strip().lower(), answered=[])
    next_item = select_next_item(state)
    return {
        "session": state.to_dict(),
        "next_item": next_item,
    }


def select_next_item(state: AdaptiveSessionState) -> dict[str, Any] | None:
    """Pick the unanswered item closest to current theta (maximum Rasch info)."""
    if state.complete:
        return None
    answered_ids = {entry["item_id"] for entry in state.answered}
    remaining = [item for item in get_skill_items(state.skill) if item.item_id not in answered_ids]
    if not remaining or len(state.answered) >= MAX_ITEMS:
        return None

    best = min(remaining, key=lambda item: abs(item.difficulty - state.theta))
    return best.render_for_learner(state.user_id)


def submit_answer(
    session_dict: dict[str, Any],
    item_id: str,
    selected_index: int,
    response_time_sec: float | None = None,
    pasted: bool = False,
) -> dict[str, Any]:
    """Record one learner response, update Rasch theta/SE, and return the next item."""
    state = AdaptiveSessionState(
        user_id=session_dict["user_id"],
        skill=session_dict["skill"],
        answered=list(session_dict.get("answered", [])),
        theta=float(session_dict.get("theta", 0.0)),
        standard_error=float(session_dict.get("standard_error", 2.0)),
        complete=bool(session_dict.get("complete", False)),
        stop_reason=session_dict.get("stop_reason", ""),
    )

    if state.complete:
        return {"session": state.to_dict(), "next_item": None}

    items = {item.item_id: item for item in get_skill_items(state.skill)}
    if item_id not in items:
        raise ValueError(f"Unknown item_id '{item_id}' for skill '{state.skill}'.")
    item = items[item_id]

    is_correct = selected_index == item.correct_index
    state.answered.append(
        {
            "item_id": item.item_id,
            "difficulty": item.difficulty,
            "selected_index": selected_index,
            "is_correct": is_correct,
            "response_time_sec": response_time_sec,
            "pasted": pasted,
        }
    )

    pairs = [(float(e["difficulty"]), bool(e["is_correct"])) for e in state.answered]
    state.theta, state.standard_error = _update_theta_and_se(pairs)

    n = len(state.answered)
    available = len(items)
    if n >= min(MAX_ITEMS, available):
        state.complete = True
        state.stop_reason = f"Reached maximum of {MAX_ITEMS} adaptive items."
    elif n >= MIN_ITEMS and state.standard_error <= EARLY_STOP_SE:
        state.complete = True
        state.stop_reason = f"Converged with standard error {state.standard_error:.2f} after {n} items."

    next_item = None if state.complete else select_next_item(state)
    return {
        "last_answer": {
            "item_id": item.item_id,
            "is_correct": is_correct,
            "difficulty": item.difficulty,
        },
        "session": state.to_dict(),
        "next_item": next_item,
    }


def summarize_session(session_dict: dict[str, Any]) -> dict[str, Any]:
    """Return adaptive evidence metrics ready to pass straight into ``scoring.score_skill_evidence``."""
    answered = session_dict.get("answered", [])
    theta = float(session_dict.get("theta", 0.0))
    se = float(session_dict.get("standard_error", 2.0))
    correct_count = sum(1 for a in answered if a.get("is_correct"))
    return {
        "user_id": session_dict["user_id"],
        "skill": session_dict["skill"],
        "items_answered": len(answered),
        "correct_count": correct_count,
        "theta": round(theta, 4),
        "standard_error": round(se, 4),
        "adaptive_score": theta_to_normalized_score(theta),
        "response_times_sec": [a["response_time_sec"] for a in answered if a.get("response_time_sec") is not None],
        "pasted_flags": [bool(a.get("pasted", False)) for a in answered],
        "complete": bool(session_dict.get("complete", False)),
    }
