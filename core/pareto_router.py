from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Sequence, Tuple

@dataclass(frozen=True)
class RouteCandidate:
    """
    A multi-hop or direct provider route in the Pareto Antichain Semiring P_Pareto(R^3).
    Cost vector = (effective_energy, latency_ms, risk_variance).
    """
    route_id: str
    hops: Tuple[str, ...]
    energy: float
    latency_ms: float
    variance: float

    def dominates(self, other: "RouteCandidate") -> bool:
        """Componentwise Pareto dominance u <= v with at least one strict inequality."""
        le_all = (
            self.energy <= other.energy
            and self.latency_ms <= other.latency_ms
            and self.variance <= other.variance
        )
        lt_any = (
            self.energy < other.energy
            or self.latency_ms < other.latency_ms
            or self.variance < other.variance
        )
        return le_all and lt_any

@dataclass
class ProviderLink:
    src: str
    dst: str
    provider_name: str
    base_coherence: float = 0.85   # c_ij in (0, 1] -> E_0 = -ln(c_ij)
    latency_ms: float = 450.0
    variance: float = 0.05
    utilization: float = 0.0       # rho_e in [0, 1)
    congestion_eta: float = 0.40   # MATH 440 Ch. 5 barrier sensitivity
    risk_theta: float = 1.0        # Entropic risk aversion parameter

    def effective_energy(self) -> float:
        """
        MATH 440 Ch. 5 (Definitions 5.3 & 5.4):
        E_tilde = -ln(c_ij) - eta * ln(1 - rho_e) + (theta / 2) * v_e
        """
        c = min(1.0, max(1e-6, self.base_coherence))
        rho = min(0.99, max(0.0, self.utilization))
        base_e = -math.log(c)
        congestion_penalty = -self.congestion_eta * math.log(1.0 - rho)
        risk_penalty = 0.5 * self.risk_theta * max(0.0, self.variance)
        return base_e + congestion_penalty + risk_penalty

class ParetoKleeneRouter:
    """
    MATH 540 Ch. 4: Lawvere Enriched Multi-Objective Pareto Kleene Star Router.
    Computes exact non-dominated provider chains A*_Pareto across (Energy, Latency, Risk).
    """

    def __init__(self, links: Optional[Sequence[ProviderLink]] = None) -> None:
        self.links: List[ProviderLink] = list(links) if links else []

    def upsert_link(self, link: ProviderLink) -> None:
        self.links = [l for l in self.links if not (l.src == link.src and l.dst == link.dst and l.provider_name == link.provider_name)]
        self.links.append(link)

    def update_telemetry(self, provider_name: str, latency_ms: float, success: bool, utilization: Optional[float] = None) -> None:
        """Online Bayesian/EWMA update of link coherence, latency, and variance after each call."""
        updated: List[ProviderLink] = []
        for l in self.links:
            if l.provider_name != provider_name:
                updated.append(l)
                continue
            obs_c = 0.98 if success else 0.15
            new_c = 0.8 * l.base_coherence + 0.2 * obs_c
            new_lat = 0.75 * l.latency_ms + 0.25 * max(1.0, latency_ms)
            lat_err = abs(latency_ms - l.latency_ms) / max(100.0, l.latency_ms)
            new_var = 0.8 * l.variance + 0.2 * (lat_err if success else 0.50)
            new_rho = l.utilization if utilization is None else min(0.99, max(0.0, utilization))
            updated.append(ProviderLink(
                src=l.src,
                dst=l.dst,
                provider_name=l.provider_name,
                base_coherence=new_c,
                latency_ms=new_lat,
                variance=new_var,
                utilization=new_rho,
                congestion_eta=l.congestion_eta,
                risk_theta=l.risk_theta,
            ))
        self.links = updated

    @staticmethod
    def pareto_prune(candidates: Sequence[RouteCandidate]) -> List[RouteCandidate]:
        """Tropical addition S_1 (+) S_2 = Min_<= (S_1 U S_2)."""
        non_dominated: List[RouteCandidate] = []
        for cand in candidates:
            if any(other.dominates(cand) for other in candidates if other is not cand):
                continue
            # Deduplicate identical hop sequences
            if not any(existing.hops == cand.hops and abs(existing.energy - cand.energy) < 1e-6 for existing in non_dominated):
                non_dominated.append(cand)
        return sorted(non_dominated, key=lambda r: (r.energy, r.latency_ms))

    def compute_pareto_frontier(self, source: str = "kernel", target: str = "cognizer", max_hops: int = 3) -> List[RouteCandidate]:
        """
        Runs Kleene Star closure A* = I (+) A (+) A^2 (+) ... over the Pareto Antichain Semiring.
        """
        # Frontier per node: node -> List[RouteCandidate]
        frontiers: Dict[str, List[RouteCandidate]] = {
            source: [RouteCandidate(route_id="identity", hops=(), energy=0.0, latency_ms=0.0, variance=0.0)]
        }

        for _ in range(max_hops):
            changed = False
            next_frontiers: Dict[str, List[RouteCandidate]] = {k: list(v) for k, v in frontiers.items()}

            for u, u_routes in frontiers.items():
                outgoing = [l for l in self.links if l.src == u]
                for link in outgoing:
                    e_cost = link.effective_energy()
                    for r in u_routes:
                        if link.provider_name in r.hops:
                            continue  # Prevent cycles
                        extended = RouteCandidate(
                            route_id="->".join((*r.hops, link.provider_name)),
                            hops=(*r.hops, link.provider_name),
                            energy=r.energy + e_cost,
                            latency_ms=r.latency_ms + link.latency_ms,
                            variance=r.variance + link.variance,
                        )
                        combined = next_frontiers.get(link.dst, []) + [extended]
                        pruned = self.pareto_prune(combined)
                        if len(pruned) != len(next_frontiers.get(link.dst, [])) or any(
                            a.route_id != b.route_id for a, b in zip(pruned, next_frontiers.get(link.dst, []))
                        ):
                            next_frontiers[link.dst] = pruned
                            changed = True

            frontiers = next_frontiers
            if not changed:
                break

        return [r for r in frontiers.get(target, []) if len(r.hops) > 0]

    def select_optimal_chain(
        self,
        source: str = "kernel",
        target: str = "cognizer",
        max_latency_ms: float = 5000.0,
    ) -> List[RouteCandidate]:
        """
        Filters the Pareto frontier by latency deadline and returns ordered fallback chain.
        """
        frontier = self.compute_pareto_frontier(source=source, target=target)
        feasible = [r for r in frontier if r.latency_ms <= max_latency_ms]
        return feasible if feasible else frontier
