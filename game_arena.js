(() => {
  "use strict";

  const DEFAULT_BUDGET = 1.5;
  const ACTIVE_PLAYERS = [
    { name: "Human Steward", kind: "human", move: 0.65 },
    { name: "Fource-A Cooperator", kind: "cooperator", move: 0.65 },
    { name: "Fource-A Reciprocal", kind: "reciprocal", move: 0.65 }
  ];
  const SEVERED_ARCHETYPES = ["Pure Defector", "Holonomy Parasite"];

  class BrowserCoherenceArena {
    constructor() {
      this.reset();
    }

    reset() {
      this.round = 0;
      this.remainingBudget = DEFAULT_BUDGET;
      this.lastConsensus = null;
      this.lastMargin = null;
      this.log = [];
      this.standings = new Map(
        ACTIVE_PLAYERS.map(player => [player.name, { ...player, points: 0, rounds: 0 }])
      );
      this.activePlayers = ACTIVE_PLAYERS.map(player => player.name);
      this.severedLegacyArchetypes = [...SEVERED_ARCHETYPES];
      return this.getStrategistContext();
    }

    playRound(humanMove = 0.65) {
      const human = Math.max(0, Math.min(1.5, Number(humanMove)));
      if (!Number.isFinite(human)) throw new TypeError("Human move must be finite.");
      const moves = [
        { name: "Human Steward", value: human },
        { name: "Fource-A Cooperator", value: 0.65 },
        { name: "Fource-A Reciprocal", value: this.lastConsensus ?? 0.65 }
      ];
      const sorted = moves.map(player => player.value).sort((a, b) => a - b);
      const consensus = sorted[1];
      const stateEval = window.LumenToposGuard?.evaluateSystemState(window.LUMEN_STATE || {});
      const margin = Number.isFinite(stateEval?.stabilityMargin)
        ? stateEval.stabilityMargin
        : 0.067;
      const availableForRound = this.remainingBudget;
      const requestedCost = moves.reduce((total, player) => total + Math.abs(player.value - consensus), 0);
      const allocation = Math.min(availableForRound, requestedCost);
      this.remainingBudget = Math.max(0, availableForRound - allocation);
      this.round += 1;
      this.lastConsensus = consensus;
      this.lastMargin = margin;

      for (const player of moves) {
        const score = Math.max(0, 1 - Math.abs(player.value - consensus));
        const standing = this.standings.get(player.name);
        standing.points = Number((standing.points + score).toFixed(4));
        standing.rounds += 1;
        standing.move = player.value;
      }

      const record = {
        round: this.round,
        consensusL1: consensus,
        stabilityMargin: margin,
        sharedBudgetUsed: allocation,
        sharedBudgetRemaining: this.remainingBudget,
        moves
      };
      this.log.push(record);
      return record;
    }

    simulateRounds(count = 10, humanMove = 0.65) {
      const rounds = Math.max(0, Math.min(100, Math.floor(Number(count))));
      const output = [];
      for (let index = 0; index < rounds; index += 1) {
        const move = index % 2 === 0
          ? Number(humanMove)
          : Math.max(0, Math.min(1.5, Number(humanMove) + (index % 4 === 1 ? 0.08 : -0.08)));
        output.push(this.playRound(move));
      }
      return output;
    }

    getStandings() {
      return [...this.standings.values()]
        .map(player => ({ ...player }))
        .sort((left, right) => right.points - left.points || left.name.localeCompare(right.name));
    }

    getStrategistContext() {
      const guard = window.LumenToposGuard;
      const stateEval = guard?.evaluateSystemState(window.LUMEN_STATE || {});
      return {
        round: this.round,
        l1Consensus: {
          metric: "absolute distance",
          value: this.lastConsensus,
          state: this.lastConsensus == null ? "awaiting first round" : "median consensus"
        },
        stabilityMargin: Number.isFinite(stateEval?.stabilityMargin)
          ? stateEval.stabilityMargin
          : this.lastMargin,
        sharedPolytopeBudget: {
          total: DEFAULT_BUDGET,
          remaining: Number(this.remainingBudget.toFixed(4)),
          units: "normalized drive budget"
        },
        activeFourceAPlayers: [...this.activePlayers],
        severedLegacyArchetypes: [...this.severedLegacyArchetypes],
        latestRound: this.log.at(-1) || null
      };
    }
  }

  window.BrowserCoherenceArena = BrowserCoherenceArena;
  window.LumenGameArena = new BrowserCoherenceArena();
})();
