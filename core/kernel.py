from __future__ import annotations
from dataclasses import dataclass
import math
from numbers import Real
from pathlib import Path
import json
import re
from typing import Callable, Dict, Any, List
from core.schema import CUCVitals, ConstraintSet, DeltaFragment
from core.regulator import evaluate_fource, validate_fource_inputs, RegulatorDirective
from core.ledger import LumenLedger
from core.topos_guard import ToposAudit, ToposGuard
from core.vitals_evaluator import compute_vitals
from hardware.actuator_dispatch import ActuatorCommand, HardwareActuatorDispatch
from hardware.sensor_ingest import HardwareSensorIngest


CognitiveFn = Callable[[Dict[str, Any], RegulatorDirective], Dict[str, Any]]


def _safe_bounded_float(value: Any, low: float, high: float, fallback: float) -> float:
    """Produce finite audit-safe values after preflight has rejected invalid inputs."""
    if not isinstance(value, Real) or isinstance(value, bool):
        return fallback
    try:
        numeric = float(value)
    except (OverflowError, TypeError, ValueError):
        return fallback
    if not math.isfinite(numeric):
        return fallback
    return min(high, max(low, numeric))

CORE_SPINE_FILES = (
    "CANON_CORE.md",
    "GOVERNANCE_MLP.md",
    "FIVE_COMMITMENTS.md",
    "LUMEN_IDENTITY_DELTA.md",
)


@dataclass
class CycleReport:
    directive: RegulatorDirective
    fragment: DeltaFragment
    output: Dict[str, Any]
    audit: ToposAudit | None = None


class LumenKernel:
    """Executes the Compose -> Constrain -> Stabilize -> Ledger heartbeat."""

    def __init__(
        self,
        ledger: LumenLedger,
        constraints: ConstraintSet | None = None,
        cognitive_fn: CognitiveFn | None = None,
        canon_dir: str | Path = "docs",
        max_retrieved_docs: int = 3,
        guard: ToposGuard | None = None,
    ) -> None:
        self.ledger = ledger
        self.constraints = constraints or ConstraintSet()
        self.cognitive_fn = cognitive_fn or self._default_noop_cognizer
        self.canon_dir = Path(canon_dir)
        self.max_retrieved_docs = max_retrieved_docs
        self._canon_cache = self._index_canon_dir(self.canon_dir)
        self.guard = guard or ToposGuard()
        self.hardware_sensor_ingest = HardwareSensorIngest(self.guard)
        self.hardware_actuator_dispatch = HardwareActuatorDispatch(self.guard)

    @staticmethod
    def _index_canon_dir(directory: Path) -> Dict[str, str]:
        if not directory.exists() or not directory.is_dir():
            return {}
        docs: Dict[str, str] = {}
        for md_file in sorted(directory.glob("*.md")):
            if md_file.name == "INDEX.md":
                continue
            content = md_file.read_text(encoding="utf-8").strip()
            if content:
                docs[md_file.name] = content
        return docs

    def _select_relevant_canon(self, query: str) -> str:
        """Loads Core Spine files plus top-K domain docs matching sensory_input."""
        if not self._canon_cache:
            return ""

        selected_names: List[str] = [
            name for name in CORE_SPINE_FILES if name in self._canon_cache
        ]

        tokens = {
            t for t in re.findall(r"[a-z0-9]{3,}", query.lower())
            if t not in {"the", "and", "for", "with", "that", "this", "from", "into"}
        }

        scored: List[tuple[int, str]] = []
        for name, content in self._canon_cache.items():
            if name in selected_names:
                continue
            haystack = f"{name.lower()} {content[:1500].lower()}"
            hits = sum(1 for tok in tokens if tok in haystack)
            if hits > 0:
                scored.append((hits, name))

        scored.sort(key=lambda item: (-item[0], item[1]))
        for _, name in scored[: self.max_retrieved_docs]:
            selected_names.append(name)

        sections = [
            f"--- CANON: {name} ---\n{self._canon_cache[name]}"
            for name in selected_names
        ]
        return "\n\n".join(sections)

    def step(
        self,
        sensory_input: str,
        vitals: CUCVitals,
        tokens_used_ratio: float = 0.0,
        audit_obstructions: List[Dict[str, Any]] | None = None,
    ) -> CycleReport:
        # 0. PREFLIGHT: validate every numeric control input before composition,
        # directive evaluation, clamping, or any call into the cognitive backend.
        preflight_errors = validate_fource_inputs(
            vitals=vitals,
            constraints=self.constraints,
            tokens_used_ratio=tokens_used_ratio,
        )
        safe_vitals = CUCVitals(
            origin_integrity=_safe_bounded_float(getattr(vitals, "origin_integrity", None), 0.0, 1.0, 0.0),
            expression_fidelity=_safe_bounded_float(getattr(vitals, "expression_fidelity", None), 0.0, 1.0, 0.0),
            historical_continuity=_safe_bounded_float(getattr(vitals, "historical_continuity", None), 0.0, 1.0, 0.0),
            resonance_stability=_safe_bounded_float(getattr(vitals, "resonance_stability", None), 0.0, 1.0, 0.0),
            phase_cost=_safe_bounded_float(getattr(vitals, "phase_cost", None), 0.0, 1.0e12, 0.0),
        )
        # Verify provenance before reading historical records into trusted context
        # or invoking the probabilistic cognitive backend.
        parent_chain_ok = self.ledger.verify_parent_chain()
        ledger_errors = [] if parent_chain_ok else [
            "LEDGER_CHAIN_INVALID: refusing cognitive execution on an unverified history."
        ]
        combined_obstructions = (
            list(audit_obstructions or []) + preflight_errors + ledger_errors
        )

        # 1. COMPOSE (x (x) y): only verified history may enter the context packet.
        history = self.ledger.recent(limit=5) if parent_chain_ok else []
        parent_id = history[-1].delta_id if history else None
        context_packet = {
            "foundational_canon": self._select_relevant_canon(sensory_input),
            "input": sensory_input,
            "recent_deltas": [d.to_dict() for d in history],
            "active_invariants": (getattr(self.constraints, "active_invariants", []) if isinstance(getattr(self.constraints, "active_invariants", []), list) else []),
            "audit_obstructions": combined_obstructions,
        }

        # 2. CONSTRAIN (Pi_K): Evaluate only validated values.
        vitals = safe_vitals
        skorokhod_vented_before = False
        if preflight_errors:
            directive = RegulatorDirective(
                mode="HALT",
                temperature=0.0,
                max_output_tokens=256,
                persistence_score=0.0,
                reason="Invalid pre-execution input: " + "; ".join(preflight_errors),
            )
        else:
            directive = evaluate_fource(
                vitals=vitals,
                constraints=self.constraints,
                tokens_used_ratio=tokens_used_ratio,
            )
        if combined_obstructions:
            directive = RegulatorDirective(
                mode="HALT",
                temperature=0.0,
                max_output_tokens=256,
                persistence_score=directive.persistence_score,
                reason="Input audit obstruction: " + "; ".join(
                    str(obstruction) for obstruction in combined_obstructions
                ),
            )

        # 3. STABILIZE (R_K): Execute bounded cognitive step unless HALTED
        if directive.mode == "HALT":
            raw_output = {
                "status": "HALTED",
                "summary": directive.reason,
                "invariants_added": [],
                "corrections": ["Execution halted by Fource circuit breaker."],
                "artifacts_modified": [],
                "return_path": "AWAIT_STEWARD",
            }
        else:
            raw_output = self.cognitive_fn(context_packet, directive)

        # 4. RUN THE LEDGER: Emit & persist compact Delta Fragment
        coherence = vitals.coherence_score
        darkness = max(
            0.0,
            0.25 * (1.0 - coherence) + 0.25 * max(0.0, vitals.phase_cost),
        )
        audit = self.guard.verify_cycle(
            vitals=vitals,
            raw_output=raw_output,
            parent_chain_ok=parent_chain_ok,
            darkness=darkness,
            obstructions=combined_obstructions,
        )

        if audit.directive_override == "HALT":
            directive = RegulatorDirective(
                mode="HALT",
                temperature=0.0,
                max_output_tokens=min(256, directive.max_output_tokens),
                persistence_score=directive.persistence_score,
                reason="Topos guard audit failed: " + "; ".join(
                    str(obstruction) for obstruction in audit.obstructions
                ),
            )
            raw_output = {
                "status": "QUARANTINED",
                "summary": directive.reason,
                "invariants_added": [],
                "corrections": [str(obstruction) for obstruction in audit.obstructions],
                "artifacts_modified": [],
                "return_path": "AWAIT_STEWARD",
            }

        fragment = DeltaFragment(
            parent_id=parent_id,
            vitals=vitals,
            invariants_added=raw_output.get("invariants_added", []),
            corrections=raw_output.get("corrections", []),
            artifacts_modified=raw_output.get("artifacts_modified", []),
            return_path=raw_output.get("return_path", "CONTINUE"),
            payload_json={
                "sha256_seal": audit.sha256_seal,
                "stability_margin": audit.stability_margin,
                "skorokhod_vented": audit.skorokhod_vented or skorokhod_vented_before,
                "obstructions": audit.obstructions,
            },
        )
        if audit.passed:
            self.ledger.append(fragment)
        else:
            self.ledger.quarantine_fragments(fragment, audit)

        return CycleReport(
            directive=directive,
            fragment=fragment,
            output=raw_output,
            audit=audit,
        )

    def step_hardware_cycle(
        self,
        raw_sensors: dict[str, float],
        raw_drive: list[float],
        noise_sigma: float = 0.05,
    ) -> tuple[CycleReport, ActuatorCommand]:
        ingest_report = self.hardware_sensor_ingest.ingest_cluster(
            raw_sensors,
            noise_sigma=noise_sigma,
        )
        ledger_valid = self.ledger.verify_parent_chain()
        recent_deltas = self.ledger.recent(limit=5) if ledger_valid else []
        hardware_obstructions = list(ingest_report.obstructions)
        if not ledger_valid:
            hardware_obstructions.append(
                "LEDGER_CHAIN_INVALID: refusing hardware-cycle cognition on unverified history."
            )
        vitals = compute_vitals(
            recent_deltas=recent_deltas,
            has_verified_input=not hardware_obstructions,
            consecutive_errors=1 if hardware_obstructions else 0,
        )
        sensor_context = (
            f"Hardware sensor consensus: {ingest_report.consensus_val:.8g}\n"
            f"Normalized sensors: {json.dumps(ingest_report.normalized_sensors, sort_keys=True)}\n"
            f"Sensor obstructions: {json.dumps(hardware_obstructions, sort_keys=True)}"
        )
        cycle_report = self.step(
            sensory_input=sensor_context,
            vitals=vitals,
            audit_obstructions=hardware_obstructions,
        )
        audit = cycle_report.audit
        stability_margin = audit.stability_margin if audit is not None else 0.0
        actuator_command = self.hardware_actuator_dispatch.dispatch_safe_command(
            raw_drive=raw_drive,
            kernel_directive=cycle_report.directive,
            stability_margin=stability_margin,
        )
        return cycle_report, actuator_command

    @staticmethod
    def _default_noop_cognizer(
        context: Dict[str, Any], directive: RegulatorDirective
    ) -> Dict[str, Any]:
        return {
            "status": "OK",
            "summary": f"Processed input in {directive.mode} mode.",
            "invariants_added": [],
            "corrections": [],
            "artifacts_modified": [],
            "return_path": "IDLE",
        }
