"""Transparent UFAP coherence calculation.

Caller-supplied values are calculation inputs, not independently substantiated
assessments. The multiplicative relationship is preserved without overstating
the evidence behind its inputs.
"""
from math import isfinite

LAYERS = ("O", "E", "H", "X")


def assess(scores):
    """Calculate C from exactly four finite normalized caller-supplied values.

    This function validates numeric shape and range only. It does not validate
    measurement rubrics, evidence, assessor independence, or authority.
    """
    if not isinstance(scores, dict) or set(scores) != set(LAYERS):
        raise ValueError("UFAP calculation requires exactly O, E, H, and X")
    normalized = {}
    for key in LAYERS:
        value = scores[key]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"UFAP {key} score must be a finite number")
        value = float(value)
        if not isfinite(value) or not 0.0 <= value <= 1.0:
            raise ValueError(f"UFAP {key} score must be within [0, 1]")
        normalized[key] = value
    coherence = normalized["O"] * normalized["E"] * normalized["H"] * normalized["X"]
    return {
        "status": "calculated_unverified",
        "assessment_status": "unsubstantiated",
        "evidence_status": "not_supplied",
        "input_source": "caller_supplied",
        "scale": [0.0, 1.0],
        "scores": normalized,
        "coherence": coherence,
        "interpretation": (
            "Provisional arithmetic result from caller-supplied layer values. "
            "Evidence, rubric validity, and assessor independence were not verified."
        ),
    }


def unassessed():
    """Represent an evaluation for which no layer scores were supplied."""
    return {
        "status": "not_assessed",
        "assessment_status": "not_assessed",
        "evidence_status": "not_supplied",
        "input_source": None,
        "scale": [0.0, 1.0],
        "scores": None,
        "coherence": None,
        "interpretation": "No UFAP layer assessment supplied; no score inferred.",
    }
