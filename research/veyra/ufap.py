"""Transparent UFAP layer scoring.

Scores are operational assessments, not truth probabilities or physical quantities.
Unassessed layers remain unavailable; they are never imputed.
"""
from math import isfinite

LAYERS = ("O", "E", "H", "X")


def assess(scores):
    """Return normalized layer scores and multiplicative coherence.

    Args:
        scores: mapping containing exactly O, E, H, X, each a finite int/float
                in [0, 1]. Missing or extra keys are rejected.
    """
    if not isinstance(scores, dict) or set(scores) != set(LAYERS):
        raise ValueError("UFAP assessment requires exactly O, E, H, and X")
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
        "status": "assessed",
        "scale": [0.0, 1.0],
        "scores": normalized,
        "coherence": coherence,
        "interpretation": "Operational UFAP coherence; not a probability of truth or physical validation.",
    }


def unassessed():
    """Explicitly represent an evaluation for which no layer scores were supplied."""
    return {
        "status": "not_assessed",
        "scale": [0.0, 1.0],
        "scores": None,
        "coherence": None,
        "interpretation": "No UFAP layer assessment supplied; no score inferred.",
    }
