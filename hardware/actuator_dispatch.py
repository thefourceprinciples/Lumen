from __future__ import annotations

import math
import time
from dataclasses import dataclass, field
from typing import Any, Sequence

from core.topos_guard import ToposGuard


@dataclass
class ActuatorCommand:
    dispatched_channels: list[float]
    gate_state: int
    shared_budget: float
    channel_max: list[float]
    effective_budget: float
    watchdog_timed_out: bool = False
    obstructions: list[str] = field(default_factory=list)


class HardwareActuatorDispatch:
    """Projects drive requests onto bounded actuator constraints; HALT is fail-closed."""

    def __init__(
        self,
        guard: ToposGuard,
        shared_budget: float = 1.0,
        channel_max: float | Sequence[float] = 1.0,
        watchdog_timeout: float = 1.0,
    ) -> None:
        self.guard = guard
        self.shared_budget = self._finite_nonnegative_config(shared_budget, "shared_budget")
        if isinstance(channel_max, Sequence) and not isinstance(channel_max, (str, bytes)):
            self._channel_max = tuple(
                self._finite_nonnegative_config(value, "channel_max")
                for value in channel_max
            )
        else:
            self._channel_max = self._finite_nonnegative_config(channel_max, "channel_max")
        self.watchdog_timeout = self._finite_nonnegative_config(
            watchdog_timeout, "watchdog_timeout"
        )
        self._last_heartbeat = time.monotonic()

    @staticmethod
    def _finite_nonnegative_config(value: Any, name: str) -> float:
        """Reject invalid physical limits instead of silently weakening a safety bound."""
        if isinstance(value, bool):
            raise ValueError(f"{name} must be a finite nonnegative number.")
        try:
            numeric = float(value)
        except (TypeError, ValueError, OverflowError) as exc:
            raise ValueError(f"{name} must be a finite nonnegative number.") from exc
        if not math.isfinite(numeric) or numeric < 0.0:
            raise ValueError(f"{name} must be a finite nonnegative number.")
        return numeric

    def heartbeat(self) -> None:
        self._last_heartbeat = time.monotonic()

    def dispatch_safe_command(
        self,
        raw_drive: Sequence[float],
        kernel_directive: Any,
        stability_margin: float,
        watchdog_heartbeat: float | None = None,
        now: float | None = None,
    ) -> ActuatorCommand:
        requested = [self._finite_nonnegative(value) for value in raw_drive]
        maxima = self._maxima_for(len(requested))
        current_time = time.monotonic() if now is None else float(now)
        heartbeat_time = self._last_heartbeat if watchdog_heartbeat is None else float(watchdog_heartbeat)
        watchdog_timed_out = (
            not math.isfinite(current_time)
            or not math.isfinite(heartbeat_time)
            or heartbeat_time > current_time
            or current_time - heartbeat_time > self.watchdog_timeout
        )
        mode = getattr(kernel_directive, "mode", kernel_directive)
        mode = str(mode).upper()
        margin = float(stability_margin)
        obstructions: list[str] = []

        if mode == "HALT":
            obstructions.append("Kernel directive HALT; actuators de-energized.")
        if watchdog_timed_out:
            obstructions.append("Hardware watchdog heartbeat timed out; actuators de-energized.")
        if not math.isfinite(margin) or margin <= 0.0:
            obstructions.append("Non-positive stability margin; actuators de-energized.")

        if obstructions:
            return ActuatorCommand(
                dispatched_channels=[0.0] * len(requested),
                gate_state=2,
                shared_budget=self.shared_budget,
                channel_max=maxima,
                effective_budget=0.0,
                watchdog_timed_out=watchdog_timed_out,
                obstructions=obstructions,
            )

        if margin <= 0.08:
            gate_state = 1
            effective_budget = self.shared_budget * min(1.0, margin / 0.08)
        else:
            gate_state = 0
            effective_budget = self.shared_budget

        projected = self._moreau_project_capped_simplex(
            requested,
            maxima,
            effective_budget,
        )
        return ActuatorCommand(
            dispatched_channels=projected,
            gate_state=gate_state,
            shared_budget=self.shared_budget,
            channel_max=maxima,
            effective_budget=effective_budget,
            watchdog_timed_out=False,
            obstructions=[],
        )

    def _maxima_for(self, channel_count: int) -> list[float]:
        if isinstance(self._channel_max, Sequence) and not isinstance(self._channel_max, (str, bytes)):
            maxima = list(self._channel_max)
            if len(maxima) != channel_count:
                raise ValueError("channel_max must have one bound per drive channel.")
            return maxima
        maximum = self._channel_max
        return [maximum] * channel_count

    @staticmethod
    def _finite_nonnegative(value: float) -> float:
        requested = float(value)
        return max(0.0, requested) if math.isfinite(requested) else 0.0

    @staticmethod
    def _moreau_project_capped_simplex(
        requested: Sequence[float],
        channel_max: Sequence[float],
        budget: float,
    ) -> list[float]:
        """Euclidean orthogonal (Moreau) projection onto box ∩ shared-budget simplex."""
        if budget <= 0.0 or not requested:
            return [0.0] * len(requested)

        capped = [
            min(float(bound), max(0.0, float(value)))
            for value, bound in zip(requested, channel_max)
        ]
        if sum(capped) <= budget:
            return capped

        low = min(float(value) - float(bound) for value, bound in zip(requested, channel_max))
        high = max(float(value) for value in requested)
        for _ in range(100):
            threshold = (low + high) / 2.0
            total = sum(
                min(float(bound), max(0.0, float(value) - threshold))
                for value, bound in zip(requested, channel_max)
            )
            if total > budget:
                low = threshold
            else:
                high = threshold

        return [
            min(float(bound), max(0.0, float(value) - high))
            for value, bound in zip(requested, channel_max)
        ]
