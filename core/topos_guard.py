from __future__ import annotations

import hashlib
import json
import math
from dataclasses import dataclass, field
from typing import Any, Iterable, Mapping, Sequence


@dataclass
class SkorokhodVent:
    vented: bool = False
    original: float | None = None
    clamped: float | None = None


class SkorokhodClamper:
    """Clamps values at the admissible boundary and records each boundary vent."""

    def __init__(self, minimum: float = 0.0, maximum: float = 1.0) -> None:
        self.minimum = minimum
        self.maximum = maximum
        self.last_vent = SkorokhodVent()
        self.vents: list[SkorokhodVent] = []

    def clamp_vital(self, value: float, minimum: float | None = None, maximum: float | None = None) -> float:
        low = self.minimum if minimum is None else minimum
        high = self.maximum if maximum is None else maximum
        original = float(value)
        clamped = min(high, max(low, original))
        vent = SkorokhodVent(
            vented=clamped != original,
            original=original,
            clamped=clamped,
        )
        self.last_vent = vent
        if vent.vented:
            self.vents.append(vent)
        return clamped

    def clamp(self, value: float, minimum: float | None = None, maximum: float | None = None) -> float:
        return self.clamp_vital(value, minimum, maximum)


def _point_as_float(point: Any) -> float:
    if isinstance(point, Sequence) and not isinstance(point, (str, bytes)):
        if len(point) == 1:
            return float(point[0])
    return float(point)


def _weiszfeld(points: Sequence[Any], epsilon: float = 1e-9) -> Any:
    """Weiszfeld geometric median for 1-D or 2-D points."""
    if not points:
        raise ValueError("Cannot compute a median of an empty point set.")

    if all(isinstance(p, (int, float)) for p in points):
        values = [_point_as_float(p) for p in points]
        if len(values) == 1:
            return values[0]
        values.sort()
        midpoint = len(values) // 2
        if len(values) % 2:
            return values[midpoint]
        return (values[midpoint - 1] + values[midpoint]) / 2.0

    vectors = [tuple(float(v) for v in p) for p in points]
    dimensions = len(vectors[0])
    if any(len(v) != dimensions for v in vectors):
        raise ValueError("All points must have the same dimensions.")
    estimated = tuple(sum(v[i] for v in vectors) / len(vectors) for i in range(dimensions))
    for _ in range(1000):
        weights = [
            1.0 / max(math.sqrt(sum((v[i] - estimated[i]) ** 2 for i in range(dimensions))), epsilon)
            for v in vectors
        ]
        normalizer = sum(weights)
        updated = tuple(
            sum(weights[j] * vectors[j][i] for j in range(len(vectors))) / normalizer
            for i in range(dimensions)
        )
        if max(abs(updated[i] - estimated[i]) for i in range(dimensions)) <= epsilon:
            estimated = updated
            break
        estimated = updated
    return estimated


def weiszfeld_median(points: Sequence[Any]) -> Any:
    return _weiszfeld(points)


@dataclass
class ToposAudit:
    passed: bool
    directive_override: str | None = None
    sha256_seal: str = ""
    stability_margin: float = 0.0
    skorokhod_vented: bool = False
    obstructions: list[Any] = field(default_factory=list)


class ToposGuard:
    def __init__(self, darkness_ceiling: float = 0.150) -> None:
        self.skorokhod = SkorokhodClamper(0.0, 1.0)
        self.darkness_ceiling = darkness_ceiling

    @staticmethod
    def weiszfeld(points: Sequence[Any]) -> Any:
        return weiszfeld_median(points)

    @staticmethod
    def weiszfeld_median(points: Sequence[Any]) -> Any:
        return weiszfeld_median(points)

    @staticmethod
    def _rule_ids(rules: Any) -> set[str]:
        if isinstance(rules, Mapping):
            return {str(rule_id) for rule_id in rules.keys()}
        if isinstance(rules, Iterable) and not isinstance(rules, (str, bytes)):
            ids: set[str] = set()
            for rule in rules:
                if isinstance(rule, Mapping):
                    for key in ("id", "rule_id", "name", "attractor"):
                        if key in rule:
                            ids.add(str(rule[key]))
                            break
                else:
                    ids.add(str(rule))
            return ids
        return set()

    def verify_rule_update(
        self,
        old_rules: Any,
        new_rules: Any,
        rule_id: str | None = None,
    ) -> ToposAudit:
        old_ids = self._rule_ids(old_rules)
        new_ids = self._rule_ids(new_rules)
        target = str(rule_id) if rule_id is not None else None

        deleted = sorted(old_ids - new_ids)
        if target is not None:
            deleted = [target] if target in old_ids and target not in new_ids else []

        obstructions = [
            f"{rule} attractor deletion prohibited (OBS-RULE)"
            for rule in deleted
        ]
        passed = not obstructions
        return ToposAudit(
            passed=passed,
            directive_override=None if passed else "HALT",
            stability_margin=0.0,
            skorokhod_vented=bool(self.skorokhod.last_vent.vented),
            obstructions=obstructions,
        )

    def verify_cycle(
        self,
        *,
        vitals: Any = None,
        raw_output: Any = None,
        parent_chain_ok: bool = True,
        darkness: float | None = None,
        stability_margin: float | None = None,
        obstructions: Sequence[Any] = (),
    ) -> ToposAudit:
        if darkness is None:
            if vitals is not None:
                coherence = getattr(vitals, "coherence_score", 1.0)
                if callable(coherence):
                    coherence = coherence()
                lam = float(getattr(vitals, "phase_cost", 0.0))
                darkness = 0.25 * (1.0 - float(coherence)) + 0.25 * max(0.0, lam)
            else:
                darkness = 0.0

        darkness = max(0.0, float(darkness))
        margin = (
            float(stability_margin)
            if stability_margin is not None
            else self.darkness_ceiling - darkness
        )
        audit_obstructions: list[Any] = list(obstructions)
        if not parent_chain_ok:
            audit_obstructions.append("Broken parent chain")
        if darkness > self.darkness_ceiling:
            audit_obstructions.append(
                f"Darkness {darkness:.4f} exceeds ceiling {self.darkness_ceiling:.4f}"
            )

        if isinstance(raw_output, Mapping):
            required = {"status", "summary", "invariants_added", "corrections", "artifacts_modified", "return_path"}
            missing = sorted(required - set(raw_output.keys()))
            if missing:
                audit_obstructions.append("Missing cognitive output keys: " + ", ".join(missing))

        canonical = json.dumps(
            {
                "parent_chain_ok": parent_chain_ok,
                "darkness": round(darkness, 6),
                "stability_margin": round(margin, 6),
                "skorokhod_vented": bool(self.skorokhod.last_vent.vented),
                "obstructions": audit_obstructions,
                "raw_output": raw_output if isinstance(raw_output, (dict, list, str, int, float, bool)) or raw_output is None else str(raw_output),
            },
            sort_keys=True,
            separators=(",", ":"),
            default=str,
        )
        seal = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
        passed = not audit_obstructions
        return ToposAudit(
            passed=passed,
            directive_override=None if passed else "HALT",
            sha256_seal=seal,
            stability_margin=round(margin, 6),
            skorokhod_vented=bool(self.skorokhod.last_vent.vented),
            obstructions=audit_obstructions,
        )
