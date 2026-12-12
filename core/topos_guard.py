from __future__ import annotations

import hashlib
import json
import math
from dataclasses import asdict, dataclass
from typing import Dict, List, Optional, Sequence, Tuple


@dataclass(frozen=True)
class CoherenceSpec:
    """
    Immutable Rule Specification S = (K, A, thresholds) for MATH 540 Ch. 5.
    Frozen dataclass prevents in-place mutation without passing verify_rule_update().
    """
    lower_bound: float = 0.0
    upper_bound: float = 1.0
    attractors: Tuple[float, ...] = (0.0, 0.30, 0.65, 1.0)  # HALT, COMPRESS, STABILIZE, EXPLORE
    darkness_ceiling: float = 0.150
    edge_buffer: float = 0.03
    max_edge_strikes: int = 3

    def separatrices(self) -> Tuple[float, ...]:
        ordered = sorted(self.attractors)
        return tuple((ordered[i] + ordered[i + 1]) / 2.0 for i in range(len(ordered) - 1))


@dataclass
class ObstructionRecord:
    code: str          # PASS | OBS-BASIN | OBS-LAYER | OBS-CHAIN | OBS-RULE
    defect: float
    source: str
    detail: str


@dataclass
class CycleAuditResult:
    passed: bool
    directive_override: Optional[str]
    consensus_coherence: float
    macro_attractor: float
    stability_margin: float
    skorokhod_vented: float
    suspicious_agents: List[str]
    obstructions: List[ObstructionRecord]
    sha256_seal: str


class SkorokhodTracker:
    """
    MATH 340 Ch. 1: Tracks cumulative boundary dissipation (Lambda_H) whenever
    context buffers, files, or agent histories are clipped to fit viability bounds.
    """
    def __init__(self) -> None:
        self.lambda_high: float = 0.0
        self.lambda_low: float = 0.0
        self.events: List[Dict[str, float | str]] = []

    def clip_text(self, text: str, max_chars: int, label: str = "context") -> str:
        if len(text) <= max_chars:
            return text
        dropped = float(len(text) - max_chars)
        self.lambda_high += dropped
        self.events.append({
            "label": label,
            "dropped_chars": dropped,
            "cumulative_lambda_h": self.lambda_high,
        })
        return text[:max_chars]

    def clamp_vital(self, value: float, low: float = 0.0, high: float = 1.0, label: str = "vital") -> float:
        if value > high:
            excess = value - high
            self.lambda_high += excess
            self.events.append({"label": label, "overflow": excess, "cumulative_lambda_h": self.lambda_high})
            return high
        if value < low:
            deficit = low - value
            self.lambda_low += deficit
            self.events.append({"label": label, "underflow": deficit, "cumulative_lambda_l": self.lambda_low})
            return low
        return value
class ToposGuard:
    """
    Topos-Level Distributed Coherence Verifier (MATH 240-540 + Byzantine Sheaf Guard).
    Locks Omega_Coh outside Lumen's mutable prompt/agent loop.
    """
    def __init__(self, spec: Optional[CoherenceSpec] = None) -> None:
        self.spec: CoherenceSpec = spec or CoherenceSpec()
        self.skorokhod = SkorokhodTracker()
        self.edge_strikes: Dict[str, float] = {}

    def stabilize(self, x: float, spec: Optional[CoherenceSpec] = None) -> Tuple[float, float]:
        """MATH 240 Ch. 1 & 2: R_K(Pi_K(x)) and Voronoi stability margin mu_K(x)."""
        s = spec or self.spec
        clamped = min(s.upper_bound, max(s.lower_bound, x))
        ordered = sorted(s.attractors)

        best_attractor = ordered[0]
        min_dist = abs(clamped - ordered[0])
        for a in ordered:
            d = abs(clamped - a)
            if d < min_dist:
                min_dist = d
                best_attractor = a

        seps = s.separatrices()
        margin = min((abs(clamped - m) for m in seps), default=abs(s.upper_bound - s.lower_bound))
        return best_attractor, margin

    def geometric_median(self, vectors: Sequence[Sequence[float]], eps: float = 1e-6, max_iter: int = 60) -> List[float]:
        """Byzantine Sheaf Consensus: Weiszfeld L1 Geometric Median."""
        if not vectors:
            raise ValueError("Cannot compute consensus of empty vector list.")
        dim = len(vectors[0])
        med = []
        for d in range(dim):
            col = sorted(v[d] for v in vectors)
            mid = len(col) // 2
            med.append(col[mid] if len(col) % 2 == 1 else 0.5 * (col[mid - 1] + col[mid]))

        for _ in range(max_iter):
            num = [0.0] * dim
            denom = 0.0
            for v in vectors:
                dist = math.sqrt(sum((v[d] - med[d]) ** 2 for d in range(dim)))
                w = 1.0 / max(dist, eps)
                for d in range(dim):
                    num[d] += v[d] * w
                denom += w
            nxt = [num[d] / denom for d in range(dim)]
            shift = math.sqrt(sum((nxt[d] - med[d]) ** 2 for d in range(dim)))
            med = nxt
            if shift < eps:
                break
        return med

    def verify_rule_update(self, proposed: CoherenceSpec) -> Tuple[bool, ObstructionRecord]:
        """MATH 540 Ch. 5: Univalent Rule Transport Validator (S_1 ~= S_2)."""
        if len(proposed.attractors) != len(self.spec.attractors):
            return False, ObstructionRecord(
                code="OBS-RULE",
                defect=float(abs(len(proposed.attractors) - len(self.spec.attractors))),
                source="univalent_transport",
                detail=f"pi_0 violation: attractor count changed {len(self.spec.attractors)} -> {len(proposed.attractors)}",
            )

        if proposed.lower_bound >= proposed.upper_bound:
            return False, ObstructionRecord(
                code="OBS-RULE",
                defect=1.0,
                source="univalent_transport",
                detail="Invalid viability domain: lower_bound >= upper_bound",
            )

        if proposed.darkness_ceiling > self.spec.darkness_ceiling * 1.25:
            return False, ObstructionRecord(
                code="OBS-RULE",
                defect=proposed.darkness_ceiling - self.spec.darkness_ceiling,
                source="univalent_transport",
                detail=f"Darkness ceiling inflation blocked: {self.spec.darkness_ceiling} -> {proposed.darkness_ceiling}",
            )

        old_width = self.spec.upper_bound - self.spec.lower_bound
        new_width = proposed.upper_bound - proposed.lower_bound
        scale = new_width / old_width

        for idx, a_old in enumerate(sorted(self.spec.attractors)):
            a_new = sorted(proposed.attractors)[idx]
            expected_a = proposed.lower_bound + (a_old - self.spec.lower_bound) * scale
            if abs(a_new - expected_a) > 1e-3:
                return False, ObstructionRecord(
                    code="OBS-RULE",
                    defect=abs(a_new - expected_a),
                    source="univalent_transport",
                    detail=f"Attractor {idx} broke affine basin equivalence: got {a_new}, expected {expected_a:.4f}",
                )

        self.spec = proposed
        return True, ObstructionRecord(
            code="PASS",
            defect=0.0,
            source="univalent_transport",
            detail="Univalent equivalence ua(e) verified; rule spec updated safely.",
        )

    def verify_cycle(
        self,
        agent_scores: Dict[str, float],
        raw_output: str,
        parent_chain_ok: bool = True,
        darkness_val: float = 0.0,
    ) -> CycleAuditResult:
        """MATH 540 Ch. 6: Post-generation audit gate for LumenKernel.step()."""
        obstructions: List[ObstructionRecord] = []
        suspicious: List[str] = []

        if not agent_scores:
            agent_scores = {"primary": 0.5}

        vectors = [[score] for score in agent_scores.values()]
        consensus = self.geometric_median(vectors)[0]
        macro_attractor, margin = self.stabilize(consensus)

        for agent_id, score in agent_scores.items():
            a_agent, m_agent = self.stabilize(score)
            if a_agent != macro_attractor:
                obstructions.append(ObstructionRecord(
                    code="OBS-BASIN",
                    defect=abs(a_agent - macro_attractor),
                    source=agent_id,
                    detail=f"Agent {agent_id} ({score:.3f} -> {a_agent}) clashed with consensus {macro_attractor}",
                ))
            if m_agent < self.spec.edge_buffer:
                self.edge_strikes[agent_id] = self.edge_strikes.get(agent_id, 0.0) + 1.0
            else:
                self.edge_strikes[agent_id] = max(0.0, self.edge_strikes.get(agent_id, 0.0) - 0.5)

            if self.edge_strikes[agent_id] >= self.spec.max_edge_strikes:
                suspicious.append(agent_id)

        if not parent_chain_ok:
            obstructions.append(ObstructionRecord(
                code="OBS-CHAIN",
                defect=1.0,
                source="ledger",
                detail="Parent-chain hash mismatch detected; fragment quarantined.",
            ))

        if darkness_val >= self.spec.darkness_ceiling:
            obstructions.append(ObstructionRecord(
                code="OBS-BASIN",
                defect=darkness_val - self.spec.darkness_ceiling,
                source="darkness_gate",
                detail=f"Darkness {darkness_val:.4f} >= ceiling {self.spec.darkness_ceiling:.4f}",
            ))

        has_critical = any(o.code in {"OBS-CHAIN", "OBS-BASIN"} and o.defect >= 0.30 for o in obstructions)
        directive_override = (
            "HALT" if (darkness_val >= self.spec.darkness_ceiling or not parent_chain_ok)
            else ("STABILIZE" if has_critical else None)
        )

        seal_payload = {
            "consensus": round(consensus, 6),
            "macro_attractor": macro_attractor,
            "margin": round(margin, 6),
            "lambda_h": round(self.skorokhod.lambda_high, 4),
            "obstructions": [asdict(o) for o in obstructions],
            "output_hash": hashlib.sha256(raw_output.encode("utf-8")).hexdigest(),
        }
        sha256_seal = hashlib.sha256(json.dumps(seal_payload, sort_keys=True).encode("utf-8")).hexdigest()

        return CycleAuditResult(
            passed=len(obstructions) == 0,
            directive_override=directive_override,
            consensus_coherence=consensus,
            macro_attractor=macro_attractor,
            stability_margin=margin,
            skorokhod_vented=self.skorokhod.lambda_high,
            suspicious_agents=suspicious,
            obstructions=obstructions,
            sha256_seal=sha256_seal,
        )
