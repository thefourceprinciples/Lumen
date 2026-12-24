from __future__ import annotations

import math
from typing import Any, Mapping, Sequence


class ParetoKleeneRouter:
    """Selects provider routes by latency, coherence, and congestion risk."""

    def __init__(self, routes: Sequence[Mapping[str, Any]]) -> None:
        self.routes: dict[str, dict[str, Any]] = {}
        for route in routes:
            record = dict(route)
            name = str(record.get("name", "")).strip()
            if not name:
                raise ValueError("Every route requires a non-empty name.")
            if name in self.routes:
                raise ValueError(f"Duplicate route name: {name}")
            record.update(
                base_coherence=self._bounded(record.get("base_coherence", 0.8), 0.0, 1.0),
                latency_ms=self._nonnegative(record.get("latency_ms", 1000.0)),
                congestion_weight=self._nonnegative(record.get("congestion_weight", 1.0)),
                utilization=self._bounded(record.get("utilization", 0.0), 0.0, 1.0),
                variance=self._nonnegative(record.get("variance", 0.0)),
                success_rate=self._bounded(record.get("success_rate", 1.0), 0.0, 1.0),
            )
            record["hops"] = record.get("hops", [name])
            self.routes[name] = record

    @staticmethod
    def _nonnegative(value: Any) -> float:
        numeric = float(value)
        if not math.isfinite(numeric):
            raise ValueError("Route metrics must be finite.")
        return max(0.0, numeric)

    @classmethod
    def _bounded(cls, value: Any, minimum: float, maximum: float) -> float:
        return min(maximum, max(minimum, cls._nonnegative(value)))

    def effective_energy(self, route: Mapping[str, Any] | str) -> dict[str, float]:
        """Return enriched latency, coherence, and risk costs for a route."""
        record = self.routes[route] if isinstance(route, str) else dict(route)
        hops = record.get("hops") or [record.get("name", "")]
        hop_records = [
            self.routes[hop] if isinstance(hop, str) else dict(hop)
            for hop in hops
        ]
        latency = 0.0
        coherence = 1.0
        risk = 0.0
        for hop in hop_records:
            base_latency = self._nonnegative(hop.get("latency_ms", 0.0))
            weight = self._nonnegative(hop.get("congestion_weight", 1.0))
            utilization = self._bounded(hop.get("utilization", 0.0), 0.0, 1.0)
            variance = self._nonnegative(hop.get("variance", 0.0))
            success_rate = self._bounded(hop.get("success_rate", 1.0), 0.0, 1.0)
            congestion = utilization * weight
            latency += base_latency * (1.0 + congestion) + math.sqrt(variance)
            hop_risk = min(1.0, congestion + min(1.0, variance / max(base_latency**2, 1.0)) + (1.0 - success_rate))
            risk = min(1.0, risk + hop_risk)
            coherence *= self._bounded(hop.get("base_coherence", 0.8), 0.0, 1.0) * success_rate * (1.0 - 0.5 * hop_risk)
        return {
            "latency_ms": latency,
            "coherence": coherence,
            "risk": risk,
        }

    def pareto_prune(
        self,
        routes: Sequence[Mapping[str, Any] | str] | None = None,
        *,
        max_latency_ms: float | None = None,
    ) -> list[dict[str, Any]]:
        """Keep feasible routes not dominated in latency, coherence, and risk."""
        candidates = [
            self.routes[item] if isinstance(item, str) else dict(item)
            for item in (routes if routes is not None else list(self.routes))
        ]
        if max_latency_ms is not None:
            deadline = self._nonnegative(max_latency_ms)
            candidates = [
                route for route in candidates
                if self.effective_energy(route)["latency_ms"] <= deadline
            ]

        def dominates(left: Mapping[str, Any], right: Mapping[str, Any]) -> bool:
            a = self.effective_energy(left)
            b = self.effective_energy(right)
            no_worse = (
                a["latency_ms"] <= b["latency_ms"]
                and a["coherence"] >= b["coherence"]
                and a["risk"] <= b["risk"]
            )
            strictly_better = (
                a["latency_ms"] < b["latency_ms"]
                or a["coherence"] > b["coherence"]
                or a["risk"] < b["risk"]
            )
            return no_worse and strictly_better

        return [
            candidate for candidate in candidates
            if not any(
                other is not candidate and dominates(other, candidate)
                for other in candidates
            )
        ]

    def select_optimal_chain(
        self,
        max_latency_ms: float | None = None,
        candidates: Sequence[str] | None = None,
    ) -> list[str]:
        """Return Pareto-feasible route names, ordered by effective energy."""
        requested = list(candidates) if candidates is not None else list(self.routes)
        unknown = [name for name in requested if name not in self.routes]
        if unknown:
            raise ValueError(f"Unknown routes: {', '.join(unknown)}")
        deadline = None if max_latency_ms is None else self._nonnegative(max_latency_ms)
        feasible = [
            self.routes[name] for name in requested
            if deadline is None
            or self.effective_energy(name)["latency_ms"] <= deadline
        ]
        frontier_names = {
            str(route["name"])
            for route in self.pareto_prune(feasible)
        }
        feasible.sort(
            key=lambda route: (
                0 if str(route["name"]) in frontier_names else 1,
                self.effective_energy(route)["risk"],
                self.effective_energy(route)["latency_ms"],
                -self.effective_energy(route)["coherence"],
                str(route["name"]),
            )
        )
        return [str(route["name"]) for route in feasible]

    def update_telemetry(
        self,
        model_name: str,
        elapsed_ms: float,
        success: bool,
        *,
        utilization: float | None = None,
    ) -> None:
        """Update latency EWMA, variance, success reliability, and link load."""
        if model_name not in self.routes:
            return
        route = self.routes[model_name]
        elapsed = self._nonnegative(elapsed_ms)
        previous = float(route["latency_ms"])
        delta = elapsed - previous
        route["latency_ms"] = 0.7 * previous + 0.3 * elapsed
        route["variance"] = 0.7 * float(route["variance"]) + 0.3 * delta**2
        route["success_rate"] = (
            0.8 * float(route["success_rate"]) + 0.2 * (1.0 if success else 0.0)
        )
        if utilization is not None:
            route["utilization"] = self._bounded(utilization, 0.0, 1.0)
        elif not success:
            route["utilization"] = min(1.0, float(route["utilization"]) + 0.15)
        else:
            route["utilization"] = max(0.0, float(route["utilization"]) - 0.05)
