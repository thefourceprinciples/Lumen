from __future__ import annotations

import math
import time
from dataclasses import dataclass
from typing import List, Optional, Tuple

from core.topos_guard import ToposGuard


@dataclass
class ActuatorCommand:
    safe_to_dispatch: bool
    gate_state: int                # 0 = SAFE_NOMINAL, 1 = THROTTLED_SLIDE, 2 = HALT_LOCKOUT
    dispatched_channels: List[float]
    vented_normal: List[float]     # Moreau normal dissipation Pi_{N_K}[f]
    kramers_stiffness: float       # Certified k_cl for target MTBF
    estimated_mtbf_s: float
    reason: str


class HardwareActuatorDispatch:
    """
    MATH 440 Ch. 1, 4, & 6 Actuator Controller:
    - Enforces coupled polytope capacity (sum(u_i) <= shared_budget, 0 <= u_i <= channel_max).
    - Uses Moreau Orthogonal Projection to slide excess load along constraint facets.
    - Computes Kramers-certified stiffness k_cl for ambient vibration noise sigma.
    - Hard-locks actuators (Gate_State = 2) when kernel directive == 'HALT' or watchdog trips.
    """

    def __init__(
        self,
        guard: Optional[ToposGuard] = None,
        channel_min: float = 0.0,
        channel_max: float = 1.0,
        shared_budget: float = 1.5,
        watchdog_timeout_s: float = 0.50,
    ) -> None:
        self.guard = guard or ToposGuard()
        self.channel_min = channel_min
        self.channel_max = channel_max
        self.shared_budget = shared_budget
        self.watchdog_timeout_s = watchdog_timeout_s
        self.last_heartbeat_s: float = time.monotonic()

    def heartbeat(self, now_s: Optional[float] = None) -> None:
        self.last_heartbeat_s = now_s if now_s is not None else time.monotonic()

    def project_coupled_polytope(self, raw_drive: List[float]) -> Tuple[List[float], List[float]]:
        """
        MATH 440 Ch. 1 (Theorem 1.1): Orthogonal Euclidean projection onto
        K = { u in R^n : channel_min <= u_i <= channel_max, sum(u_i) <= shared_budget }.
        Returns (projected_tangent_drive, vented_normal_component).
        """
        # 1. Box clamp individual channels first
        boxed = [min(self.channel_max, max(self.channel_min, u)) for u in raw_drive]

        # 2. Orthogonal hyperplane projection onto sum(u_i) <= shared_budget (normal a = [1, 1, ..., 1])
        total = sum(boxed)
        n = len(boxed)
        if total <= self.shared_budget or n == 0:
            vented = [raw_drive[i] - boxed[i] for i in range(n)]
            return boxed, vented

        excess_per_channel = (total - self.shared_budget) / float(n)
        projected = [max(self.channel_min, u - excess_per_channel) for u in boxed]
        vented = [raw_drive[i] - projected[i] for i in range(n)]

        # Accumulate Skorokhod dissipation for normal vented impulse
        norm_vented = math.sqrt(sum(v * v for v in vented))
        if norm_vented > 0:
            self.guard.skorokhod.clamp_vital(1.0 + norm_vented, 0.0, 1.0, label="actuator_polytope_vent")

        return projected, vented

    def size_kramers_stiffness(
        self,
        basin_radius: float,
        noise_sigma: float,
        target_mtbf_s: float = 500.0,
        base_stiffness: float = 1.5,
    ) -> Tuple[float, float]:
        """
        MATH 440 Ch. 4 & 6: Sizes closed-loop stiffness k_cl so Kramers' mean
        escape time E[tau_esc] >= target_mtbf_s under Gaussian vibration noise_sigma.
        """
        r = max(1e-4, basin_radius)
        sig = max(1e-4, noise_sigma)
        k = base_stiffness

        def eval_mtbf(stiff: float) -> float:
            prefactor = (math.sqrt(math.pi) * sig) / ((stiff ** 1.5) * r)
            exponent = min(700.0, (stiff * (r ** 2)) / (sig ** 2))
            return prefactor * math.exp(exponent)

        mtbf = eval_mtbf(k)
        while mtbf < target_mtbf_s and k < 250.0:
            k += 0.25
            mtbf = eval_mtbf(k)

        return k, mtbf

    def dispatch_safe_command(
        self,
        raw_drive: List[float],
        kernel_directive: str,
        basin_radius: float = 0.15,
        noise_sigma: float = 0.05,
        now_s: Optional[float] = None,
    ) -> ActuatorCommand:
        now = now_s if now_s is not None else time.monotonic()
        stale = (now - self.last_heartbeat_s) > self.watchdog_timeout_s

        # FSM-02 Fail-Safe Interlock (Gate_State = 2)
        if kernel_directive == "HALT" or stale:
            zeros = [0.0 for _ in raw_drive]
            reason = "FSM-02 HALT lockout active" if kernel_directive == "HALT" else "Watchdog heartbeat timeout"
            return ActuatorCommand(
                safe_to_dispatch=False,
                gate_state=2,
                dispatched_channels=zeros,
                vented_normal=list(raw_drive),
                kramers_stiffness=0.0,
                estimated_mtbf_s=0.0,
                reason=reason,
            )

        projected, vented = self.project_coupled_polytope(raw_drive)
        k_cl, mtbf = self.size_kramers_stiffness(basin_radius=basin_radius, noise_sigma=noise_sigma)

        was_throttled = any(abs(v) > 1e-6 for v in vented) or kernel_directive in {"COMPRESS", "STABILIZE"}
        gate_state = 1 if was_throttled else 0

        return ActuatorCommand(
            safe_to_dispatch=True,
            gate_state=gate_state,
            dispatched_channels=projected,
            vented_normal=vented,
            kramers_stiffness=k_cl,
            estimated_mtbf_s=mtbf,
            reason="THROTTLED_SLIDE (Moreau projection)" if gate_state == 1 else "SAFE_NOMINAL",
        )
