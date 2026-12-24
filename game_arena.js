(() => {
  "use strict";

  const DEFAULT_BUDGET = 1.5;
  const BASIN_TOLERANCE = 0.15;
  const SEVERANCE_THRESHOLD = 0.15;
  const ACTIVE_PLAYERS = [
    { name: "Human Steward", kind: "human", move: 0.65 },
    { name: "Fource-A Cooperator", kind: "cooperator", move: 0.65 },
    { name: "Fource-A Reciprocal", kind: "reciprocal", move: 0.65 }
  ];
  const SEVERED_ARCHETYPES = ["Pure Defector", "Holonomy Parasite"];

  async function sha256Hex(text) {
    if (!window.crypto?.subtle) return `fallback:${text}`;
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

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
      this.pendingCommits = new Map();
      this.standings = new Map(
        ACTIVE_PLAYERS.map(p => [p.name, { ...p, points: 0, rounds: 0, trustWeight: 1.0, severed: false }])
      );
      this.activePlayers = ACTIVE_PLAYERS.map(p => p.name);
      this.severedLegacyArchetypes = [...SEVERED_ARCHETYPES];
      return this.getStrategistContext();
    }

    async commitMove(playerName, moveValue, salt) {
      const hash = await sha256Hex(`${playerName}|${Number(moveValue).toFixed(6)}|${salt}`);
      this.pendingCommits.set(playerName, { hash, committedAt: Date.now() });
      return { player: playerName, commitmentHash: hash };
    }

    async revealMove(playerName, moveValue, salt) {
      const pending = this.pendingCommits.get(playerName);
      if (!pending) return { verified: false, reason: "NO_COMMITMENT_FOUND" };
      const expected = await sha256Hex(`${playerName}|${Number(moveValue).toFixed(6)}|${salt}`);
      this.pendingCommits.delete(playerName);
      if (expected !== pending.hash) {
        this.slashPlayer(playerName, "COMMIT_REVEAL_MISMATCH");
        return { verified: false, reason: "COMMIT_REVEAL_MISMATCH" };
      }
      return { verified: true, value: Number(moveValue) };
    }

    slashPlayer(playerName, reason) {
      const standing = this.standings.get(playerName);
      if (!standing) return;
      standing.trustWeight = Number((standing.trustWeight * 0.5).toFixed(4));
      if (standing.trustWeight < SEVERANCE_THRESHOLD && !standing.severed) {
        standing.severed = true;
        this.activePlayers = this.activePlayers.filter(n => n !== playerName);
        this.severedLegacyArchetypes.push(`${playerName} (${reason})`);
      }
    }
    playRound(humanMove = 0.65) {
      const human = Math.max(0, Math.min(1.5, Number(humanMove)));
      if (!Number.isFinite(human)) throw new TypeError("Human move must be finite.");
      const rawMoves = [
        { name: "Human Steward", value: human },
        { name: "Fource-A Cooperator", value: 0.65 },
        { name: "Fource-A Reciprocal", value: this.lastConsensus ?? 0.65 }
      ];
      const moves = rawMoves.filter(m => !this.standings.get(m.name)?.severed);
      const sorted = moves.map(p => p.value).sort((a, b) => a - b);
      const consensus = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0.65;
      const stateEval = window.LumenToposGuard?.evaluateSystemState(window.LUMEN_STATE || {});
      const margin = Number.isFinite(stateEval?.stabilityMargin) ? stateEval.stabilityMargin : 0.067;

      const requestedCost = moves.reduce((sum, p) => sum + Math.abs(p.value - consensus), 0);
      const allocation = Math.min(this.remainingBudget, requestedCost);
      this.remainingBudget = Math.max(0, this.remainingBudget - allocation);
      this.round += 1;
      this.lastConsensus = consensus;
      this.lastMargin = margin;

      const slashedThisRound = [];
      for (const player of moves) {
        const standing = this.standings.get(player.name);
        const deviation = Math.abs(player.value - consensus);
        if (deviation > BASIN_TOLERANCE) {
          this.slashPlayer(player.name, `DEVIATION_${deviation.toFixed(3)}`);
          slashedThisRound.push(player.name);
        } else {
          standing.trustWeight = Number(Math.min(1.0, standing.trustWeight + 0.02).toFixed(4));
        }
        const rawScore = Math.max(0, 1 - deviation);
        const weightedScore = rawScore * standing.trustWeight;
        standing.points = Number((standing.points + weightedScore).toFixed(4));
        standing.rounds += 1;
        standing.move = player.value;
      }

      const record = {
        round: this.round,
        consensusL1: consensus,
        stabilityMargin: margin,
        sharedBudgetUsed: allocation,
        sharedBudgetRemaining: this.remainingBudget,
        slashedPlayers: slashedThisRound,
        moves
      };
      this.log.push(record);
      return record;
    }

    simulateRounds(count = 10, humanMove = 0.65) {
      const rounds = Math.max(0, Math.min(100, Math.floor(Number(count))));
      const output = [];
      for (let i = 0; i < rounds; i++) {
        const move = i % 2 === 0
          ? Number(humanMove)
          : Math.max(0, Math.min(1.5, Number(humanMove) + (i % 4 === 1 ? 0.08 : -0.08)));
        output.push(this.playRound(move));
      }
      return output;
    }

    getStandings() {
      return [...this.standings.values()]
        .map(p => ({ ...p }))
        .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
    }

    getStrategistContext() {
      const stateEval = window.LumenToposGuard?.evaluateSystemState(window.LUMEN_STATE || {});
      return {
        round: this.round,
        l1Consensus: {
          metric: "absolute distance",
          value: this.lastConsensus,
          state: this.lastConsensus == null ? "awaiting first round" : "median consensus"
        },
        stabilityMargin: Number.isFinite(stateEval?.stabilityMargin) ? stateEval.stabilityMargin : this.lastMargin,
        sharedPolytopeBudget: { total: DEFAULT_BUDGET, remaining: Number(this.remainingBudget.toFixed(4)), units: "normalized drive budget" },
        activeFourceAPlayers: [...this.activePlayers],
        severedLegacyArchetypes: [...this.severedLegacyArchetypes],
        latestRound: this.log.at(-1) || null
      };
    }
  }

  window.BrowserCoherenceArena = BrowserCoherenceArena;
  window.LumenGameArena = new BrowserCoherenceArena();
})();
