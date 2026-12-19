"""
Scoring, Status, Confidence & Integrity Engine (PRD v2: S1, S2, V8, V10).

Design principles:
- Evidence over claims: Levels 0-4 come only from scored evidence.
- Explain everything: Every result includes a plain-language ``why`` line.
- No automatic accusations: Fast (<3s) or pasted answers produce neutral
  integrity notes and down-weighted confidence — never accusation labels.
- Protected attributes never score: ``college``, ``marks``, ``name``,
  ``gender``, ``country``, and ``language`` are never inputs to scoring.
- Open answers strictly cap at Level 3 (S2); Level 4 requires executed code.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

# Official PRD v2 statuses (V8)
STATUS_VERIFIED = "Verified"
STATUS_PROVISIONAL = "Provisional"
STATUS_NEEDS_LIVE = "Needs live verification"
STATUS_INVALID = "Invalid"

VALID_STATUSES = (
    STATUS_VERIFIED,
    STATUS_PROVISIONAL,
    STATUS_NEEDS_LIVE,
    STATUS_INVALID,
)

# Official PRD v2 confidence weights (V8, P1)
CONFIDENCE_GOOD = "good"
CONFIDENCE_PROVISIONAL = "provisional"
CONFIDENCE_LOW = "low"

CONFIDENCE_WEIGHTS: dict[str, float] = {
    CONFIDENCE_GOOD: 1.0,
    CONFIDENCE_PROVISIONAL: 0.6,
    CONFIDENCE_LOW: 0.3,
}

# Language-neutral rubric concepts mapped across English (en), Hindi (hi),
# and Kannada (kn). Adding synonyms here improves parity without penalising
# non-English explanations.
CONCEPT_LEXICON: dict[str, dict[str, tuple[str, ...]]] = {
    "loop": {
        "en": ("loop", "iterate", "for ", "while ", "repeat", "each item"),
        "hi": ("लूप", "दोहरा", "प्रत्येक", "बार-बार"),
        "kn": ("ಲೂಪ್", "ಮರುಕಳಿಸು", "ಪ್ರತಿಯೊಂದು", "ಪುನರಾವರ್ತನೆ"),
    },
    "condition": {
        "en": ("if ", "else", "condition", "check", "branch", "when "),
        "hi": ("यदि", "अगर", "शर्त", "जांच", "अन्यथा"),
        "kn": ("ಆದರೆ", "ಷರತ್ತು", "ಪರಿಶೀಲಿಸು", "ಇಲ್ಲದಿದ್ದರೆ"),
    },
    "complexity": {
        "en": ("o(n)", "o(log n)", "o(1)", "time complexity", "space", "linear", "constant", "hash", "dictionary", "map"),
        "hi": ("जटिलता", "समय", "तेज़", "हैश", "नक्शा"),
        "kn": ("ಸಂಕೀರ್ಣತೆ", "ಸಮಯ", "ವೇಗ", "ಹ್ಯಾಶ್", "ನಕ್ಷೆ"),
    },
    "edge_case": {
        "en": ("empty", "null", "none", "zero", "negative", "duplicate", "boundary", "edge case", "error", "exception"),
        "hi": ("खाली", "शून्य", "ऋणात्मक", "त्रुटि", "अपवाद", "डुप्लिकेट"),
        "kn": ("ಖಾಲಿ", "ಶೂನ್ಯ", "ಋಣಾತ್ಮಕ", "ದೋಷ", "ವಿಶೇಷ ಸಂದರ್ಭ"),
    },
    "return_value": {
        "en": ("return", "output", "result", "value", "sum", "count", "list", "sorted"),
        "hi": ("वापस", "परिणाम", "आउटपुट", "मान", "जोड़", "गिनती"),
        "kn": ("ಹಿಂತಿರುಗಿಸು", "ಫಲಿತಾಂಶ", "ಔಟ್‌ಪುಟ್", "ಮೌಲ್ಯ", "ಮೊತ್ತ", "ಎಣಿಕೆ"),
    },
    "data_query": {
        "en": ("select", "join", "group by", "where", "index", "aggregate", "filter", "distinct", "having"),
        "hi": ("चुनें", "जोड़ना", "समूह", "फ़िल्टर", "सूचकांक"),
        "kn": ("ಆಯ್ಕೆ", "ಸೇರಿಸು", "ಗುಂಪು", "ಫಿಲ್ಟರ್", "ಸೂಚ್ಯಂಕ"),
    },
    "state_handling": {
        "en": ("state", "async", "await", "promise", "callback", "immutable", "variable", "update"),
        "hi": ("स्थिति", "अपडेट", "बदलना", "प्रतीक्षा"),
        "kn": ("ಸ್ಥಿತಿ", "ನವೀಕರಣ", "ಬದಲಾಯಿಸು", "ನಿರೀಕ್ಷೆ"),
    },
    "decomposition": {
        "en": ("function", "helper", "modular", "reuse", "parameter", "step", "first", "then", "finally"),
        "hi": ("फ़ंक्शन", "चरण", "पहले", "फिर", "अंत में", "मददगार"),
        "kn": ("ಫಂಕ್ಷನ್", "ಹಂತ", "ಮೊದಲು", "ನಂತರ", "ಕೊನೆಯಲ್ಲಿ"),
    },
}

DEFAULT_SKILL_CONCEPTS: dict[str, tuple[str, ...]] = {
    "python": ("loop", "condition", "edge_case", "return_value", "complexity", "decomposition"),
    "sql": ("data_query", "condition", "edge_case", "return_value", "complexity"),
    "javascript": ("state_handling", "loop", "condition", "edge_case", "return_value", "decomposition"),
    "algorithms": ("complexity", "loop", "condition", "edge_case", "decomposition"),
    "data_structures": ("complexity", "edge_case", "return_value", "decomposition"),
    "system_design": ("complexity", "state_handling", "edge_case", "decomposition", "data_query"),
    "git": ("decomposition", "state_handling", "edge_case", "return_value"),
}

# Level thresholds for normalized composite score in [0.0, 1.0]
LEVEL_DESCRIPTIONS: dict[int, str] = {
    0: "No verified evidence yet",
    1: "Foundational understanding demonstrated",
    2: "Working application on standard tasks",
    3: "Strong mastery with edge-case reasoning",
    4: "Verified advanced mastery backed by executed code",
}


@dataclass(frozen=True)
class IntegrityAssessment:
    """Neutral integrity flags (V10) — never accusations."""

    fast_answer_count: int
    pasted_answer_count: int
    penalty_factor: float
    notes: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class SkillScoreResult:
    """Explainable skill evaluation result (S1, S2, V8, V10)."""

    skill: str
    level: int
    plausible_range: list[int]
    raw_score: float
    status: str
    confidence: str
    confidence_weight: float
    capped_from_level_4: bool
    has_executed_code_evidence: bool
    why: str
    integrity: dict[str, Any]
    matched_concepts: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def assess_integrity(
    response_times_sec: list[float] | None = None,
    pasted_flags: list[bool] | None = None,
    fast_threshold_sec: float = 3.0,
) -> IntegrityAssessment:
    """
    Produce neutral integrity notes for fast (<3s) or pasted answers (V10).

    These notes down-weight confidence rather than accusing the learner.
    """
    times = response_times_sec or []
    pasted = pasted_flags or []

    fast_count = sum(1 for t in times if t is not None and t < fast_threshold_sec)
    pasted_count = sum(1 for flag in pasted if flag)

    notes: list[str] = []
    penalty = 0.0

    if fast_count > 0:
        notes.append(
            f"{fast_count} response(s) submitted under {fast_threshold_sec:.0f}s; confidence down-weighted (informational note, not an accusation)."
        )
        penalty += min(0.35, 0.12 * fast_count)

    if pasted_count > 0:
        notes.append(
            f"{pasted_count} pasted response(s) detected; confidence down-weighted and understanding check recommended (AI-assisted work is allowed)."
        )
        penalty += min(0.35, 0.15 * pasted_count)

    penalty_factor = round(max(0.3, 1.0 - penalty), 2)
    return IntegrityAssessment(
        fast_answer_count=fast_count,
        pasted_answer_count=pasted_count,
        penalty_factor=penalty_factor,
        notes=notes,
    )


def score_open_explanation(
    skill: str,
    text: str,
    expected_concepts: list[str] | None = None,
) -> tuple[float, list[str]]:
    """
    Score an open-text explanation using a language-neutral concept rubric.

    Supports English, Hindi, and Kannada keywords equally so wording or
    language never biases the rubric score.
    """
    cleaned = (text or "").strip().lower()
    if not cleaned:
        return 0.0, []

    skill_key = skill.strip().lower().replace(" ", "_")
    concepts = expected_concepts or list(
        DEFAULT_SKILL_CONCEPTS.get(
            skill_key,
            ("loop", "condition", "edge_case", "return_value", "decomposition"),
        )
    )
    if not concepts:
        return 0.0, []

    matched: list[str] = []
    for concept in concepts:
        lang_map = CONCEPT_LEXICON.get(concept)
        if not lang_map:
            if concept.lower() in cleaned:
                matched.append(concept)
            continue
        if any(
            keyword.lower() in cleaned
            for keywords in lang_map.values()
            for keyword in keywords
        ):
            matched.append(concept)

    # Concept coverage drives 80% of open score; minimal length completeness drives 20%.
    coverage = len(matched) / len(concepts)
    token_count = len(cleaned.split())
    depth = min(1.0, token_count / 20.0)
    score = round(min(1.0, (0.8 * coverage) + (0.2 * depth)), 4)
    return score, matched


def _score_to_level(raw_score: float) -> int:
    """Map normalized evidence score [0.0, 1.0] to discrete Level 0-4."""
    if raw_score >= 0.85:
        return 4
    if raw_score >= 0.68:
        return 3
    if raw_score >= 0.45:
        return 2
    if raw_score >= 0.22:
        return 1
    return 0


def _classify_confidence(
    evidence_count: int,
    standard_error: float | None,
    integrity: IntegrityAssessment,
    has_executed_code: bool,
) -> str:
    """Determine PRD confidence tier: good (1.0), provisional (0.6), or low (0.3)."""
    if integrity.fast_answer_count >= 2 or integrity.pasted_answer_count >= 2:
        return CONFIDENCE_LOW
    if integrity.penalty_factor < 0.7:
        return CONFIDENCE_LOW
    if integrity.penalty_factor < 1.0:
        return CONFIDENCE_PROVISIONAL
    if standard_error is not None and standard_error > 0.75:
        return CONFIDENCE_LOW
    if standard_error is not None and standard_error > 0.48:
        return CONFIDENCE_PROVISIONAL
    if evidence_count >= 3 and has_executed_code:
        return CONFIDENCE_GOOD
    if evidence_count >= 4:
        return CONFIDENCE_GOOD
    if evidence_count >= 2:
        return CONFIDENCE_PROVISIONAL
    return CONFIDENCE_LOW


def _classify_status(
    level: int,
    confidence: str,
    integrity: IntegrityAssessment,
    is_valid_submission: bool,
    understanding_passed: bool | None,
) -> str:
    """Determine PRD status (V8): Verified, Provisional, Needs live verification, or Invalid."""
    if not is_valid_submission:
        return STATUS_INVALID
    if understanding_passed is False:
        return STATUS_NEEDS_LIVE
    if integrity.fast_answer_count >= 2 or integrity.pasted_answer_count >= 2:
        return STATUS_NEEDS_LIVE
    if level == 0:
        return STATUS_PROVISIONAL
    if confidence == CONFIDENCE_GOOD:
        return STATUS_VERIFIED
    if confidence == CONFIDENCE_PROVISIONAL:
        return STATUS_PROVISIONAL
    return STATUS_NEEDS_LIVE


def score_skill_evidence(
    *,
    skill: str,
    adaptive_score: float | None = None,
    executed_code_score: float | None = None,
    open_explanation: str | None = None,
    understanding_passed: bool | None = None,
    standard_error: float | None = None,
    evidence_count: int = 0,
    response_times_sec: list[float] | None = None,
    pasted_flags: list[bool] | None = None,
    is_valid_submission: bool = True,
    **_ignored_protected_attributes: Any,
) -> SkillScoreResult:
    """
    Compute explainable skill level (0-4), plausible range, status, and confidence.

    Any extra keyword arguments (such as ``college``, ``marks``, ``name``,
    ``gender``, ``country``, ``language``) are intentionally ignored so
    protected attributes can NEVER influence scoring (Principle 4).
    """
    if not is_valid_submission:
        integrity = assess_integrity(response_times_sec, pasted_flags)
        return SkillScoreResult(
            skill=skill,
            level=0,
            plausible_range=[0, 0],
            raw_score=0.0,
            status=STATUS_INVALID,
            confidence=CONFIDENCE_LOW,
            confidence_weight=CONFIDENCE_WEIGHTS[CONFIDENCE_LOW],
            capped_from_level_4=False,
            has_executed_code_evidence=False,
            why="Submission failed basic validity checks and earned no verified level.",
            integrity=integrity.to_dict(),
            matched_concepts=[],
        )

    integrity = assess_integrity(response_times_sec, pasted_flags)

    open_score = 0.0
    matched_concepts: list[str] = []
    if open_explanation:
        open_score, matched_concepts = score_open_explanation(skill, open_explanation)

    # Combine only verified evidence signals with transparent weights.
    weighted_parts: list[tuple[str, float, float]] = []
    if adaptive_score is not None:
        weighted_parts.append(("adaptive", max(0.0, min(1.0, adaptive_score)), 0.40))
    if executed_code_score is not None:
        weighted_parts.append(("executed_code", max(0.0, min(1.0, executed_code_score)), 0.45))
    if open_explanation is not None:
        weighted_parts.append(("explanation", open_score, 0.15))

    if not weighted_parts:
        raw_score = 0.0
    else:
        total_weight = sum(w for _, _, w in weighted_parts)
        raw_score = round(sum(val * w for _, val, w in weighted_parts) / total_weight, 4)

    has_executed_code = executed_code_score is not None and executed_code_score >= 0.6
    computed_level = _score_to_level(raw_score)

    # PRD v2 rule S2: Open answers cap at Level 3; Level 4 needs executed-code evidence.
    capped_from_level_4 = False
    if computed_level == 4 and not has_executed_code:
        computed_level = 3
        capped_from_level_4 = True

    inferred_evidence_count = evidence_count or len(weighted_parts)
    if adaptive_score is not None and evidence_count == 0:
        inferred_evidence_count += 2

    confidence = _classify_confidence(
        evidence_count=inferred_evidence_count,
        standard_error=standard_error,
        integrity=integrity,
        has_executed_code=has_executed_code,
    )
    status = _classify_status(
        level=computed_level,
        confidence=confidence,
        integrity=integrity,
        is_valid_submission=is_valid_submission,
        understanding_passed=understanding_passed,
    )

    # Plausible range reflects uncertainty (wider for provisional/low confidence).
    spread = 0 if confidence == CONFIDENCE_GOOD else 1
    low_bound = max(0, computed_level - spread)
    high_bound = min(4 if has_executed_code else 3, computed_level + spread)
    plausible_range = [low_bound, high_bound]

    # Build human-readable "why" explanation (Principle 2).
    reasons: list[str] = [
        f"Level {computed_level} ({LEVEL_DESCRIPTIONS[computed_level]}) from composite evidence score {raw_score * 100:.2f}/100."
    ]
    if adaptive_score is not None:
        reasons.append(f"Adaptive test: {adaptive_score * 100:.1f}%.")
    if executed_code_score is not None:
        reasons.append(f"Executed code tests: {executed_code_score * 100:.1f}%.")
    if open_explanation is not None:
        reasons.append(
            f"Explanation rubric: {open_score * 100:.1f}% ({len(matched_concepts)} concepts matched)."
        )
    if capped_from_level_4:
        reasons.append("Capped at Level 3 because Level 4 requires executed-code evidence (rule S2).")
    if understanding_passed is False:
        reasons.append("Understanding check was weak; routed to 'Needs live verification'.")
    if integrity.notes:
        reasons.append(" ".join(integrity.notes))

    return SkillScoreResult(
        skill=skill,
        level=computed_level,
        plausible_range=plausible_range,
        raw_score=raw_score,
        status=status,
        confidence=confidence,
        confidence_weight=CONFIDENCE_WEIGHTS[confidence],
        capped_from_level_4=capped_from_level_4,
        has_executed_code_evidence=has_executed_code,
        why=" ".join(reasons),
        integrity=integrity.to_dict(),
        matched_concepts=matched_concepts,
    )
