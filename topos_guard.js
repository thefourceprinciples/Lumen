(function (global) {
  "use strict";

  const DEFAULT_SPEC = Object.freeze({
    lowerBound: 0.0,
    upperBound: 1.0,
    attractors: Object.freeze([0.0, 0.30, 0.65, 1.0]), // HALT, COMPRESS, STABILIZE, EXPLORE
    darknessCeiling: 0.150,
    edgeBuffer: 0.03,
    maxEdgeStrikes: 3
  });

  class BrowserSkorokhodTracker {
    constructor() {
      this.lambdaHigh = 0;
      this.lambdaLow = 0;
      this.events = [];
    }

    /**
     * MATH 340 Ch. 1: Replaces silent .slice() truncation with boundary dissipation logging.
     */
    clipText(text, maxChars, label = "context") {
      if (typeof text !== "string" || text.length <= maxChars) return text || "";
      const dropped = text.length - maxChars;
      this.lambdaHigh += dropped;
      this.events.push({
        ts: new Date().toISOString(),
        label,
        droppedChars: dropped,
        cumulativeLambdaH: this.lambdaHigh
      });
      return text.slice(0, maxChars);
    }

    clampVital(val, low = 0.0, high = 1.0, label = "vital") {
      if (val > high) {
        const excess = val - high;
        this.lambdaHigh += excess;
        this.events.push({ ts: new Date().toISOString(), label, overflow: excess, cumulativeLambdaH: this.lambdaHigh });
        return high;
      }
      if (val < low) {
        const deficit = low - val;
        this.lambdaLow += deficit;
        this.events.push({ ts: new Date().toISOString(), label, underflow: deficit, cumulativeLambdaL: this.lambdaLow });
        return low;
      }
      return val;
    }
  }

  class BrowserToposGuard {
    constructor(spec = DEFAULT_SPEC) {
      this.spec = spec;
      this.skorokhod = new BrowserSkorokhodTracker();
      this.edgeStrikes = {};
      this.obstructionLedger = [];
    }

    stabilize(x) {
      const clamped = Math.min(this.spec.upperBound, Math.max(this.spec.lowerBound, x));
      const ordered = [...this.spec.attractors].sort((a, b) => a - b);

      let best = ordered[0];
      let minDist = Math.abs(clamped - ordered[0]);
      for (const a of ordered) {
        const d = Math.abs(clamped - a);
        if (d < minDist) {
          minDist = d;
          best = a;
        }
      }

      let margin = this.spec.upperBound - this.spec.lowerBound;
      for (let i = 0; i < ordered.length - 1; i++) {
        const sep = (ordered[i] + ordered[i + 1]) / 2.0;
        margin = Math.min(margin, Math.abs(clamped - sep));
      }
      return { attractor: best, margin };
    }

    geometricMedian(values, eps = 1e-6, maxIter = 60) {
      if (!values || values.length === 0) return 0.5;
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      let med = sorted.length % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);

      for (let iter = 0; iter < maxIter; iter++) {
        let num = 0;
        let denom = 0;
        for (const v of values) {
          const w = 1.0 / Math.max(Math.abs(v - med), eps);
          num += v * w;
          denom += w;
        }
        const nxt = num / denom;
        if (Math.abs(nxt - med) < eps) {
          med = nxt;
          break;
        }
        med = nxt;
      }
      return med;
    }

    /**
     * Single source of truth for Darkness & CUC Vitals (unmasks the 0.148 clamp bug).
     */
    evaluateSystemState(vitals, rawDarkness) {
      const O = this.skorokhod.clampVital(vitals.O ?? 1.0, 0, 1, "O");
      const E = this.skorokhod.clampVital(vitals.E ?? 1.0, 0, 1, "E");
      const H = this.skorokhod.clampVital(vitals.H ?? 1.0, 0, 1, "H");
      const X = this.skorokhod.clampVital(vitals.X ?? 1.0, 0, 1, "X");

      // True Darkness: never artificially capped at 0.148
      const darkness = Math.max(0, Number.isFinite(rawDarkness) ? rawDarkness : 1.0 - H);
      const halted = darkness >= this.spec.darknessCeiling || H <= 0.30;

      if (darkness >= this.spec.darknessCeiling) {
        this.obstructionLedger.push({
          ts: new Date().toISOString(),
          code: "OBS-BASIN",
          source: "darkness_gate",
          defect: Number((darkness - this.spec.darknessCeiling).toFixed(4)),
          detail: `Darkness ${darkness.toFixed(4)} breached ceiling ${this.spec.darknessCeiling}`
        });
      }

      return { O, E, H, X, darkness, halted };
    }

    /**
     * Audits multi-step agent outputs from runAgentStack() without overwriting prior context.
     */
    auditAgentStack(stepRecords) {
      const scores = stepRecords.map(s => s.coherence ?? 0.65);
      const consensus = this.geometricMedian(scores);
      const { attractor: macroAttractor, margin } = this.stabilize(consensus);
      const suspicious = [];
      const obstructions = [];

      for (const step of stepRecords) {
        const sVal = step.coherence ?? 0.65;
        const { attractor: stepAttractor, margin: stepMargin } = this.stabilize(sVal);

        if (stepAttractor !== macroAttractor) {
          const obs = {
            ts: new Date().toISOString(),
            code: "OBS-BASIN",
            source: step.persona || "agent",
            defect: Math.abs(stepAttractor - macroAttractor),
            detail: `${step.persona} (${sVal.toFixed(2)} -> ${stepAttractor}) clashed with consensus ${macroAttractor}`
          };
          obstructions.push(obs);
          this.obstructionLedger.push(obs);
        }

        if (stepMargin < this.spec.edgeBuffer) {
          this.edgeStrikes[step.persona] = (this.edgeStrikes[step.persona] || 0) + 1;
        } else {
          this.edgeStrikes[step.persona] = Math.max(0, (this.edgeStrikes[step.persona] || 0) - 0.5);
        }

        if (this.edgeStrikes[step.persona] >= this.spec.maxEdgeStrikes) {
          suspicious.push(step.persona);
        }
      }

      return {
        passed: obstructions.length === 0 && suspicious.length === 0,
        consensusCoherence: consensus,
        macroAttractor,
        stabilityMargin: margin,
        skorokhodVented: this.skorokhod.lambdaHigh,
        suspiciousAgents: suspicious,
        obstructions
      };
    }
  }

  global.LumenToposGuard = new BrowserToposGuard();
})(window);
