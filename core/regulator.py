from __future__ import annotations

import math
from numbers import Real
from dataclasses import dataclass
from core.schema import CUCVitals, ConstraintSet


@dataclass
class RegulatorDirective:
    """Deterministic control outputs modulating the LLM cognitive layer."""
    mode: str
    temperature: float
    max_output_tokens: int
    persistence_score: float
    reason: str


def _finite_real(value: object) -> bool:
    if not isinstance(value, Real) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(float(value))
    except (OverflowError, TypeError, ValueError):
        return False


def validate_fource_inputs(
    vitals: CUCVitals,
    constraints: ConstraintSet,
    constraint_compatibility: float = 1.0,
    tokens_used_ratio: float = 0.0,
) -> list[str]:
    """Validate all regulator inputs before arithmetic or cognitive execution."""
    errors: list[str] = []
    if not isinstance(vitals, CUCVitals):
        return ["INVALID_VITALS_OBJECT"]
    if not isinstance(constraints, ConstraintSet):
        return ["INVALID_CONSTRAINT_SET"]

    for name in (
        "origin_integrity",
        "expression_fidelity",
        "historical_continuity",
        "resonance_stability",
    ):
        value = getattr(vitals, name, None)
        if not _finite_real(value):
            errors.append(f"NONFINITE_OR_NONNUMERIC_VITAL:{name}")
        elif not 0.0 <= float(value) <= 1.0:
            errors.append(f"VITAL_OUT_OF_RANGE:{name}")

    phase_cost = getattr(vitals, "phase_cost", None)
    if not _finite_real(phase_cost):
        errors.append("NONFINITE_OR_NONNUMERIC_VITAL:phase_cost")
    elif float(phase_cost) < 0.0:
        errors.append("NEGATIVE_PHASE_COST")

    if not _finite_real(tokens_used_ratio):
        errors.append("NONFINITE_OR_NONNUMERIC_TOKENS_USED_RATIO")
    elif not 0.0 <= float(tokens_used_ratio) <= 1.0:
        errors.append("TOKENS_USED_RATIO_OUT_OF_RANGE")

    if not _finite_real(constraint_compatibility):
        errors.append("NONFINITE_OR_NONNUMERIC_CONSTRAINT_COMPATIBILITY")
    elif not 0.0 <= float(constraint_compatibility) <= 1.0:
        errors.append("CONSTRAINT_COMPATIBILITY_OUT_OF_RANGE")

    for name in ("max_tokens_per_cycle", "max_steps_per_cycle"):
        value = getattr(constraints, name, None)
        if not isinstance(value, int) or isinstance(value, bool) or value <= 0:
            errors.append(f"INVALID_CONSTRAINT:{name}")

    min_coherence = getattr(constraints, "min_coherence_threshold", None)
    if not _finite_real(min_coherence) or not 0.0 <= float(min_coherence) <= 1.0:
        errors.append("INVALID_CONSTRAINT:min_coherence_threshold")

    max_phase_cost = getattr(constraints, "max_phase_cost", None)
    if not _finite_real(max_phase_cost) or float(max_phase_cost) < 0.0:
        errors.append("INVALID_CONSTRAINT:max_phase_cost")

    invariants = getattr(constraints, "active_invariants", None)
    if not isinstance(invariants, list) or any(not isinstance(item, str) for item in invariants):
        errors.append("INVALID_CONSTRAINT:active_invariants")

    return errors


def compute_coupling_efficiency(
    amp_i: float, amp_j: float, phase_error: float, epsilon: float = 1e-4
) -> float:
    """Relational coupling metric: F_ij = (A_i * A_j) / (|delta_phi_ij| + eps)."""
    return (amp_i * amp_j) / (abs(phase_error) + epsilon)


def evaluate_fource(
    vitals: CUCVitals,
    constraints: ConstraintSet,
    constraint_compatibility: float = 1.0,
    tokens_used_ratio: float = 0.0,
) -> RegulatorDirective:
    """Fail-closed regulator: malformed numeric state can never authorize execution."""
    errors = validate_fource_inputs(
        vitals, constraints, constraint_compatibility, tokens_used_ratio
    )
    if errors:
        return RegulatorDirective(
            mode="HALT",
            temperature=0.0,
            max_output_tokens=256,
            persistence_score=0.0,
            reason="Invalid pre-execution input: " + "; ".join(errors),
        )

    c_score = float(vitals.coherence_score)
    lam = float(vitals.phase_cost)
    persistence = (c_score * float(constraint_compatibility)) - lam

    if c_score < 0.30 or lam > float(constraints.max_phase_cost):
        return RegulatorDirective(
            mode="HALT",
            temperature=0.0,
            max_output_tokens=256,
            persistence_score=round(persistence, 4),
            reason=f"Circuit breaker triggered (C={c_score:.2f}, lambda={lam:.2f}).",
        )

    if tokens_used_ratio >= 0.80:
        return RegulatorDirective(
            mode="COMPRESS",
            temperature=0.1,
            max_output_tokens=1024,
            persistence_score=round(persistence, 4),
            reason="Context saturation >= 80%; compressing state into Delta Fragment.",
        )

    if c_score < constraints.min_coherence_threshold:
        return RegulatorDirective(
            mode="STABILIZE",
            temperature=0.2,
            max_output_tokens=min(2048, constraints.max_tokens_per_cycle),
            persistence_score=round(persistence, 4),
            reason=f"Coherence below target ({c_score:.2f} < {constraints.min_coherence_threshold}).",
        )

    return RegulatorDirective(
        mode="EXPLORE",
        temperature=0.6,
        max_output_tokens=constraints.max_tokens_per_cycle,
        persistence_score=round(persistence, 4),
        reason="System within nominal CUC equilibrium.",
    )
