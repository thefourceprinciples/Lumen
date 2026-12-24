from __future__ import annotations

import argparse
import math
import random
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

from core.topos_guard import CoherenceSpec, ToposGuard


@dataclass
class PlayerState:
    name: str
    archetype: str
    is_legacy: bool
    connected: bool = True
    cumulative_payoff: float = 0.0
    vented_waste: float = 0.0
    strain_strikes: float = 0.0
    last_action: float = 0.50
    history: List[float] = field(default_factory=list)


class CoherenceGameArena:
    """
    Playable Multi-Agent Arena comparing Fource-A Coherence Archetypes
    against Legacy Unconstrained Players inside a Coupled Polytope K.
    """

    def __init__(
        self,
        rounds: int = 20,
        shared_budget: float = 2.4,
        surgery_threshold: float = 2.5,
        seed: int = 42,
    ) -> None:
        self.rounds = rounds
        self.shared_budget = shared_budget
        self.surgery_threshold = surgery_threshold
        self.rng = random.Random(seed)

        # Target nominal attractor = 0.65 (separatrices at 0.475 and 0.825)
        self.spec = CoherenceSpec(
            lower_bound=0.0,
            upper_bound=1.0,
            attractors=(0.0, 0.30, 0.65, 1.0),
            edge_buffer=0.035,
            max_edge_strikes=3,
        )
        self.guard = ToposGuard(spec=self.spec)
        self.target_attractor = 0.65
        self.current_state = 0.65

        self.players: List[PlayerState] = [
            PlayerState("Harmonizer_1", "Hodge Harmonizer", is_legacy=False),
            PlayerState("Slider_1", "Tangent Slider", is_legacy=False),
            PlayerState("Catalyst_1", "Separatrix Catalyst", is_legacy=False),
            PlayerState("Parasite_1", "Holonomy Parasite", is_legacy=True),
            PlayerState("Defector_1", "Pure Defector", is_legacy=True),
            PlayerState("Maximizer_1", "Unbounded Maximizer", is_legacy=True),
        ]

    def choose_action(self, player: PlayerState, round_idx: int, human_move: Optional[float] = None) -> float:
        """Selects raw proposed action in R before polytope projection & Topos audit."""
        if human_move is not None and player.archetype == "Human Pilot":
            return human_move

        if player.archetype == "Hodge Harmonizer":
            # Pulls drifted system state smoothly back toward nominal attractor (0.65)
            correction = 0.65 * (self.target_attractor - self.current_state)
            return self.target_attractor + correction

        if player.archetype == "Tangent Slider":
            # Reads shared capacity pressure and slides tangentially to avoid wall clipping
            active_count = max(1, sum(1 for p in self.players if p.connected))
            fair_share = self.shared_budget / float(active_count)
            return min(fair_share, self.target_attractor)

        if player.archetype == "Separatrix Catalyst":
            # Injects calibrated perturbation if system stagnates near lower basin, else stabilizes
            if self.current_state < 0.48:
                return 0.78  # Controlled jump across 0.475 separatrix
            return self.target_attractor + self.rng.uniform(-0.02, 0.02)

        if player.archetype == "Holonomy Parasite":
            # Slow-drift spoofer: camps right on the inside edge of the 0.825 separatrix
            return 0.812 if round_idx % 2 == 1 else 0.488

        if player.archetype == "Pure Defector":
            # Betrays consensus abruptly by dumping to 0.05 to starve neighbors
            return 0.05

        if player.archetype == "Unbounded Maximizer":
            # Classical Homo Economicus: tries to grab 1.80 (> 1.0 ceiling) every round
            return 1.80

        return self.target_attractor

    def project_polytope(self, raw_actions: Dict[str, float]) -> Tuple[Dict[str, float], Dict[str, float]]:
        """Moreau Orthogonal Projection onto [0, 1]^n intersected with sum(u_i) <= shared_budget."""
        if not raw_actions:
            return {}, {}

        boxed = {k: min(1.0, max(0.0, v)) for k, v in raw_actions.items()}
        total = sum(boxed.values())
        n = len(boxed)

        if total <= self.shared_budget:
            vented = {k: abs(raw_actions[k] - boxed[k]) for k in raw_actions}
            return boxed, vented

        excess = (total - self.shared_budget) / float(n)
        projected = {k: max(0.0, boxed[k] - excess) for k in boxed}
        vented = {k: abs(raw_actions[k] - projected[k]) for k in raw_actions}
        return projected, vented

    def step_round(self, round_idx: int, human_move: Optional[float] = None) -> Dict[str, object]:
        active = [p for p in self.players if p.connected]
        if not active:
            return {"round": round_idx, "consensus": self.current_state, "severed": []}

        # 1. Gather raw proposals & enforce coupled polytope projection
        raw_proposals = {p.name: self.choose_action(p, round_idx, human_move) for p in active}
        projected, vented = self.project_polytope(raw_proposals)

        # 2. Byzantine L1 Geometric Median Consensus (resists defectors & parasites)
        vectors = [[val] for val in projected.values()]
        consensus = self.guard.geometric_median(vectors)[0]
        macro_attractor, margin = self.guard.stabilize(consensus)
        self.current_state = consensus

        # 3. Systemic coherence bonus (higher when network stays close to 0.65 with low waste)
        total_vented = sum(vented.values())
        system_coherence = max(0.0, 1.0 - abs(consensus - self.target_attractor) - 0.15 * total_vented)

        severed_this_round: List[str] = []

        # 4. Compute payoffs, edge-hugging strikes, and Topos Obstruction Surgery
        for p in active:
            u_proj = projected[p.name]
            waste = vented[p.name]
            p.last_action = u_proj
            p.history.append(u_proj)
            p.vented_waste += waste

            p_attractor, p_margin = self.guard.stabilize(u_proj)
            basin_defect = abs(p_attractor - macro_attractor)

            # Strain accumulates from basin clashes + separatrix edge-hugging
            edge_penalty = 1.0 if p_margin < self.spec.edge_buffer else 0.0
            if basin_defect > 0.0 or edge_penalty > 0.0:
                p.strain_strikes += (1.0 if basin_defect > 0 else 0.0) + edge_penalty
            else:
                p.strain_strikes = max(0.0, p.strain_strikes - 0.35)

            # Payoff = personal throughput * systemic coherence - boundary dissipation penalty
            round_payoff = (u_proj * (0.4 + 0.8 * system_coherence)) - (0.65 * waste)
            p.cumulative_payoff += round_payoff

            # Topos Obstruction Surgery: sever edges exceeding strain threshold
            if p.strain_strikes >= self.surgery_threshold:
                p.connected = False
                severed_this_round.append(f"{p.name} ({p.archetype})")

        return {
            "round": round_idx,
            "consensus": round(consensus, 4),
            "macro_attractor": macro_attractor,
            "margin": round(margin, 4),
            "system_coherence": round(system_coherence, 3),
            "severed": severed_this_round,
        }

    def run_tournament(self, interactive: bool = False) -> None:
        if interactive:
            self.players.insert(0, PlayerState("You", "Human Pilot", is_legacy=False))
            self.shared_budget += 0.45

        print("\n=== FOURCE-A COHERENCE GAME THEORY ARENA ===")
        print(f"Viability Polytope K = [0, 1]^N, Shared Budget = {self.shared_budget:.2f}, Target Attractor = {self.target_attractor}\n")

        for r in range(1, self.rounds + 1):
            human_val: Optional[float] = None
            if interactive:
                you = next(p for p in self.players if p.archetype == "Human Pilot")
                if you.connected:
                    raw_in = input(f"Round {r}/{self.rounds} [State={self.current_state:.3f}] Enter action (0.0-1.5, Enter=0.65): ").strip()
                    human_val = float(raw_in) if raw_in else 0.65

            summary = self.step_round(r, human_move=human_val)
            if summary["severed"] or r in {1, 5, 10, 15, self.rounds}:
                sever_note = f" | SURGERY SEVERED: {', '.join(summary['severed'])}" if summary["severed"] else ""
                print(
                    f"Round {r:02d} | L1 Consensus={summary['consensus']:.3f} "
                    f"(Basin={summary['macro_attractor']}, μ_K={summary['margin']:.3f}) | "
                    f"Coherence={summary['system_coherence']:.3f}{sever_note}"
                )

        print("\n=== FINAL STANDINGS (SORTED BY CUMULATIVE PAYOFF) ===")
        ranked = sorted(self.players, key=lambda p: p.cumulative_payoff, reverse=True)
        header = f"{'Rank':<5} {'Player':<14} {'Archetype':<21} {'Status':<11} {'Payoff':>8} {'Vented Λ_H':>11}"
        print(header)
        print("-" * len(header))
        for idx, p in enumerate(ranked, start=1):
            status = "ACTIVE" if p.connected else "SEVERED"
            print(
                f"{idx:<5} {p.name:<14} {p.archetype:<21} {status:<11} "
                f"{p.cumulative_payoff:>8.3f} {p.vented_waste:>11.3f}"
            )


def main() -> None:
    parser = argparse.ArgumentParser(description="Playable Fource-A Game Theory Arena")
    parser.add_argument("--rounds", type=int, default=20, help="Number of tournament rounds")
    parser.add_argument("--interactive", action="store_true", help="Join the arena as Human Pilot")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    args = parser.parse_args()

    arena = CoherenceGameArena(rounds=args.rounds, seed=args.seed)
    arena.run_tournament(interactive=args.interactive)


if __name__ == "__main__":
    main()
