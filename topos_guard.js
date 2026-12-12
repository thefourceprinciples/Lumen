(() => {
  "use strict";

  const DARKNESS_CEILING = 0.150;
  const DEFAULT_RULE_SPEC = {
    pi_0: 1,
    lowerBound: 0,
    upperBound: 1,
    darknessCeiling: DARKNESS_CEILING,
    affineScale: 1,
    affineOffset: 0
  };
  let activeRuleSpec = { ...DEFAULT_RULE_SPEC };
  const EDGE_SEPARATRIX = 0.475;
  const EDGE_TOLERANCE = 0.005;
  let skorokhod;
  function clamp(value, minimum, maximum) {
    const numeric = Number.isFinite(Number(value)) ? Number(value) : minimum;
    return Math.max(minimum, Math.min(maximum, numeric));
  }

  function unverifiedPenalty(text) {
    const str = String(text || "");
    const fakeVerseHits = (str.match(/\b(Apocryphon|Sophia|Dialogue|Gospel of Mary|Gospel of Thomas)\s+\d+:\d+/gi) || []).length;
    const rawUnverified = (str.match(/\b(UNVERIFIED|SPECULATIVE|FABRICATED)\b/gi) || []).length;
    return Math.min(0.25, rawUnverified * 0.03 + fakeVerseHits * 0.08);
  }

  function evaluateSystemState(vitalsOrState, text = "") {
    const state = vitalsOrState && vitalsOrState.vitals ? vitalsOrState : { vitals: vitalsOrState || {} };
    const vitals = state.vitals || {};
    const clampVital = (name) => {
      const rawValue = Number(vitals[name]);
      const finiteValue = Number.isFinite(rawValue) ? rawValue : 0;
      const clampedValue = clamp(finiteValue, 0, 1);
      if (!Number.isFinite(rawValue) || clampedValue !== finiteValue) {
        skorokhod.recordVitalOverflow(name, vitals[name], clampedValue);
      } else {
        skorokhod.clearActiveVitalOverflow(name);
      }
      return clampedValue;
    };
    const O = clampVital("O");
    const E = clampVital("E");
    const H = clampVital("H");
    const X = clampVital("X");
    const lambda = clampVital("lambda");
    const C = O * E * H * X;
    const interfaceMismatch = state.attachedContext ? 0.01 : 0.0;
    const darkness = Math.max(
      0,
      0.25 * (1 - C) + 0.25 * lambda + 0.25 * interfaceMismatch + unverifiedPenalty(text)
    );
    const obstructions = [];
    if (O === 0) obstructions.push("Origin integrity collapsed");
    if (E === 0) obstructions.push("Expression fidelity collapsed");
    if (H === 0) obstructions.push("Historical continuity collapsed");
    if (X === 0) obstructions.push("Resonance stability collapsed");
    const darknessCeiling = activeRuleSpec.darknessCeiling;
    if (darkness >= darknessCeiling) obstructions.push(`Darkness ${darkness.toFixed(4)} reached ceiling ${darknessCeiling.toFixed(3)}`);

    return {
      O,
      E,
      H,
      X,
      lambda,
      C,
      darkness,
      darknessCeiling,
      stabilityMargin: darknessCeiling - darkness,
      halted: darkness >= darknessCeiling || C <= 0 || X <= 0,
      obstructions
    };
  }

  function runeSignature(evalText = "") {
    const state = window.LUMEN_STATE || {};
    const stateEval = evaluateSystemState(state, evalText);
    if (stateEval.halted) {
      return {
        sig: "ᛰ → ᚺ → ᛁ",
        status: "HALT D(t) (ᛰ)",
        halted: true,
        C: stateEval.C,
        darkness: stateEval.darkness,
        obstructions: stateEval.obstructions
      };
    }
    if (state.driftMode) {
      return {
        sig: "ᛈ → ᛒ → ᛢ",
        status: "SANDBOX DRIFT (ᛈ)",
        halted: false,
        C: stateEval.C,
        darkness: stateEval.darkness,
        obstructions: stateEval.obstructions
      };
    }
    if (state.attachedContext) {
      return {
        sig: "ᛡ → ᛥ → ᛪ",
        status: "TIER-A SEALED (ᛪ)",
        halted: false,
        C: stateEval.C,
        darkness: stateEval.darkness,
        obstructions: stateEval.obstructions
      };
    }
    return {
      sig: "ᛢ → ᛥ → ᛪ",
      status: "SEALED (ᛪ)",
      halted: false,
      C: stateEval.C,
      darkness: stateEval.darkness,
      obstructions: stateEval.obstructions
    };
  }

  function auditAgentStack(records) {
    const stack = Array.isArray(records) ? records : [];
    const suspiciousAgents = [];
    const acceptedRecords = [];

    for (const record of stack) {
      const text = String(record?.reply || "");
      const stateEval = evaluateSystemState(window.LUMEN_STATE || {}, text);
      const score = Number(record?.coherence);
      const edgeHugging = Number.isFinite(score) &&
        Math.abs(score - EDGE_SEPARATRIX) <= EDGE_TOLERANCE;
      const suspicious = stateEval.halted ||
        edgeHugging ||
        /UNVERIFIED|SPECULATIVE|FABRICATED|MISSING WITNESS|CONTRADICT/i.test(text);

      if (suspicious) {
        const reason = edgeHugging
          ? `Agent coherence hugs the ${EDGE_SEPARATRIX.toFixed(3)} separatrix`
          : stateEval.obstructions.length
            ? stateEval.obstructions.join("; ")
            : "Suspicious or contradictory output";
        const suspiciousAgent = {
          persona: record?.persona || record?.p || "unknown",
          label: record?.label || "",
          reason,
          darkness: stateEval.darkness
        };
        suspiciousAgents.push(suspiciousAgent);
        skorokhod.recordObstruction({
          code: "AGENT_AUDIT_OBSTRUCTION",
          source: suspiciousAgent.persona,
          defect: suspiciousAgent.reason,
          detail: suspiciousAgent.label || `Darkness ${suspiciousAgent.darkness.toFixed(4)}`,
          timestamp: new Date().toISOString()
        });
      } else {
        acceptedRecords.push(record);
      }
    }

    return {
      passed: suspiciousAgents.length === 0,
      suspiciousAgents,
      acceptedRecords,
      obstructionLedger: skorokhod.obstructionLedger
    };
  }

  class BrowserSkorokhodTracker {
    constructor() {
      this.vented = false;
      this.ventedChars = 0;
      this.vitalOverflow = 0;
      this.obstructionLedger = [];
      this.activeVitalOverflows = new Map();
    }

    clipText(text, limit, label = "text", mode = "head") {
      const source = String(text ?? "");
      if (source.length <= limit) {
        return {
          text: source,
          vented: false,
          originalLength: source.length,
          retainedLength: source.length,
          label
        };
      }

      const clippedText = mode === "tail" ? source.slice(-limit) : source.slice(0, limit);
      this.vented = true;
      const droppedLength = source.length - clippedText.length;
      this.ventedChars += droppedLength;
      this.obstructionLedger.push({
        code: "SKOROKHOD_CLIP",
        source: label,
        defect: "text overflow",
        detail: `Dropped ${droppedLength} of ${source.length} characters.`,
        originalLength: source.length,
        retainedLength: clippedText.length,
        droppedLength,
        timestamp: new Date().toISOString()
      });
      return {
        text: clippedText,
        vented: true,
        originalLength: source.length,
        retainedLength: clippedText.length,
        droppedLength,
        label
      };
    }

    recordObstruction(obstruction) {
      const signature = [obstruction.code, obstruction.source, obstruction.defect, obstruction.detail].join("|");
      if (this.obstructionLedger.some(entry =>
        [entry.code, entry.source, entry.defect, entry.detail].join("|") === signature
      )) return;
      this.obstructionLedger.push(obstruction);
    }

    recordVitalOverflow(source, value, clampedValue) {
      const signature = String(value);
      if (this.activeVitalOverflows.get(source) === signature) return;
      this.activeVitalOverflows.set(source, signature);
      this.vitalOverflow += 1;
      this.vented = true;
      this.obstructionLedger.push({
        code: "SKOROKHOD_VITAL_OVERFLOW",
        source,
        defect: "vital outside [0,1]",
        detail: `Clamped ${String(value)} to ${clampedValue}.`,
        timestamp: new Date().toISOString()
      });
    }

    clearActiveVitalOverflow(source) {
      this.activeVitalOverflows.delete(source);
    }

    clearObstructionLedger() {
      this.obstructionLedger.length = 0;
    }
  }

  class ParetoProviderRouter {
    constructor(routes) {
      this.routes = new Map();
      for (const route of routes || []) {
        if (!route?.name || this.routes.has(route.name)) {
          throw new Error("Provider routes require unique names.");
        }
        this.routes.set(route.name, {
          name: route.name,
          baseCoherence: this._bounded(route.baseCoherence ?? 0.8, 0, 1),
          latencyMs: this._nonnegative(route.latencyMs ?? 1000),
          congestionWeight: this._nonnegative(route.congestionWeight ?? 1),
          utilization: this._bounded(route.utilization ?? 0, 0, 1),
          variance: this._nonnegative(route.variance ?? 0),
          successRate: this._bounded(route.successRate ?? 1, 0, 1),
          hops: route.hops || [route.name]
        });
      }
    }

    _nonnegative(value) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) throw new Error("Provider metrics must be finite.");
      return Math.max(0, numeric);
    }

    _bounded(value, minimum, maximum) {
      return Math.min(maximum, Math.max(minimum, this._nonnegative(value)));
    }

    effectiveEnergy(routeOrName) {
      const route = typeof routeOrName === "string" ? this.routes.get(routeOrName) : routeOrName;
      if (!route) throw new Error(`Unknown provider route: ${routeOrName}`);
      const hopRoutes = (route.hops || [route.name]).map(hop =>
        typeof hop === "string" ? this.routes.get(hop) : hop
      );
      let latency = 0;
      let coherence = 1;
      let risk = 0;
      for (const hop of hopRoutes) {
        if (!hop) throw new Error(`Unknown provider hop in route ${route.name}.`);
        const baseLatency = this._nonnegative(hop.latencyMs ?? hop.latency_ms ?? 0);
        const weight = this._nonnegative(hop.congestionWeight ?? hop.congestion_weight ?? 1);
        const utilization = this._bounded(hop.utilization ?? 0, 0, 1);
        const variance = this._nonnegative(hop.variance ?? 0);
        const successRate = this._bounded(hop.successRate ?? hop.success_rate ?? 1, 0, 1);
        const hopCoherence = this._bounded(hop.baseCoherence ?? hop.base_coherence ?? 0.8, 0, 1);
        const congestion = utilization * weight;
        const hopLatency = baseLatency * (1 + congestion) + Math.sqrt(variance);
        const hopRisk = Math.min(1, congestion + Math.min(1, variance / Math.max(baseLatency ** 2, 1)) + (1 - successRate));
        latency += hopLatency;
        risk = Math.min(1, risk + hopRisk);
        coherence *= hopCoherence * successRate * (1 - 0.5 * hopRisk);
      }
      return { latencyMs: latency, coherence, risk };
    }

    paretoPrune(routes = [...this.routes.keys()], maxLatencyMs = Number.MAX_VALUE) {
      const deadline = this._nonnegative(maxLatencyMs);
      const candidates = routes.map(route =>
        typeof route === "string" ? this.routes.get(route) : route
      ).filter(route => route && this.effectiveEnergy(route).latencyMs <= deadline);
      const dominates = (left, right) => {
        const a = this.effectiveEnergy(left);
        const b = this.effectiveEnergy(right);
        return a.latencyMs <= b.latencyMs &&
          a.coherence >= b.coherence &&
          a.risk <= b.risk &&
          (a.latencyMs < b.latencyMs || a.coherence > b.coherence || a.risk < b.risk);
      };
      return candidates.filter(candidate =>
        !candidates.some(other => other !== candidate && dominates(other, candidate))
      );
    }

    selectOptimalChain(options = {}) {
      if (typeof options === "number") options = { maxLatencyMs: options };
      const {
        maxLatencyMs = Number.MAX_VALUE,
        candidates = [...this.routes.keys()]
      } = options || {};
      const deadline = this._nonnegative(maxLatencyMs);
      const unknown = candidates.filter(name => !this.routes.has(name));
      if (unknown.length) throw new Error(`Unknown provider routes: ${unknown.join(", ")}`);
      const feasible = candidates
        .map(name => this.routes.get(name))
        .filter(route => this.effectiveEnergy(route).latencyMs <= deadline);
      const frontier = new Set(this.paretoPrune(feasible, deadline).map(route => route.name));
      return feasible.sort((left, right) => {
        const a = this.effectiveEnergy(left);
        const b = this.effectiveEnergy(right);
        return (frontier.has(right.name) - frontier.has(left.name)) ||
          a.risk - b.risk ||
          a.latencyMs - b.latencyMs ||
          b.coherence - a.coherence ||
          left.name.localeCompare(right.name);
      }).map(route => route.name);
    }

    updateTelemetry(providerName, elapsedMs, success, utilization = undefined) {
      const route = this.routes.get(providerName);
      if (!route) return;
      const elapsed = this._nonnegative(elapsedMs);
      const delta = elapsed - route.latencyMs;
      route.latencyMs = 0.7 * route.latencyMs + 0.3 * elapsed;
      route.variance = 0.7 * route.variance + 0.3 * delta ** 2;
      route.successRate = 0.8 * route.successRate + 0.2 * (success ? 1 : 0);
      route.utilization = utilization === undefined
        ? (success ? Math.max(0, route.utilization - 0.05) : Math.min(1, route.utilization + 0.15))
        : this._bounded(utilization, 0, 1);
    }
  }

  skorokhod = new BrowserSkorokhodTracker();

  class BrowserToposGuard {
    constructor() {
      this.DARKNESS_CEILING = DARKNESS_CEILING;
      this.skorokhod = skorokhod;
      this.spec = { ...activeRuleSpec };
      this.router = new ParetoProviderRouter([
        { name: "ollama", baseCoherence: 0.84, latencyMs: 650, congestionWeight: 0.45 },
        { name: "groq", baseCoherence: 0.94, latencyMs: 430, congestionWeight: 0.75 },
        { name: "openrouter", baseCoherence: 0.89, latencyMs: 980, congestionWeight: 0.65 },
        { name: "open-core", baseCoherence: 0.76, latencyMs: 1800, congestionWeight: 0.95 }
      ]);
    }

    evaluateSystemState(vitalsOrState, text = "") {
      return evaluateSystemState(vitalsOrState, text);
    }

    evaluateDarknessDiagnostic(text = "") {
      return evaluateSystemState(window.LUMEN_STATE || {}, text).darkness;
    }

    evaluateRuneSignature(text = "") {
      return runeSignature(text);
    }

    auditAgentStack(records) {
      return auditAgentStack(records);
    }

    verifyRuleUpdate(proposedSpec) {
      const current = this.spec;
      const proposal = proposedSpec && typeof proposedSpec === "object"
        ? proposedSpec
        : {};
      const next = {
        ...current,
        ...proposal,
        affineScale: proposal.affineScale == null ? 1 : Number(proposal.affineScale),
        affineOffset: proposal.affineOffset == null ? 0 : Number(proposal.affineOffset)
      };
      const reasons = [];
      const finite = value => Number.isFinite(Number(value));

      if (!finite(next.pi_0) || Number(next.pi_0) !== Number(current.pi_0)) {
        reasons.push(`pi_0 attractor count must remain ${current.pi_0}`);
      }
      if (
        !finite(next.lowerBound) ||
        !finite(next.upperBound) ||
        Number(next.lowerBound) >= Number(next.upperBound)
      ) {
        reasons.push("lowerBound must be less than upperBound");
      }
      if (
        !finite(next.darknessCeiling) ||
        Number(next.darknessCeiling) < 0 ||
        Number(next.darknessCeiling) > Number(current.darknessCeiling) * 1.25
      ) {
        reasons.push(`darknessCeiling must be at most ${Number(current.darknessCeiling) * 1.25}`);
      }

      const scale = Number(next.affineScale);
      const offset = Number(next.affineOffset);
      const transformedLower = Number(current.lowerBound) * scale + offset;
      const transformedUpper = Number(current.upperBound) * scale + offset;
      const tolerance = 1e-9 * Math.max(
        1,
        Math.abs(transformedLower),
        Math.abs(transformedUpper),
        Math.abs(Number(next.lowerBound)),
        Math.abs(Number(next.upperBound))
      );
      if (
        !Number.isFinite(scale) ||
        scale <= 0 ||
        !Number.isFinite(offset) ||
        Math.abs(Number(next.lowerBound) - transformedLower) > tolerance ||
        Math.abs(Number(next.upperBound) - transformedUpper) > tolerance
      ) {
        reasons.push("basin bounds must follow an invertible affine scaling");
      }

      if (reasons.length) {
        const record = {
          code: "OBS-RULE",
          accepted: false,
          reasons,
          proposed: { ...next },
          timestamp: new Date().toISOString()
        };
        this.skorokhod.recordObstruction({
          code: record.code,
          source: "verifyRuleUpdate",
          defect: reasons.join("; "),
          detail: JSON.stringify(record.proposed),
          timestamp: record.timestamp
        });
        return { ok: false, record };
      }

      const record = {
        accepted: true,
        previous: { ...current },
        next: { ...next },
        affine: { scale, offset },
        timestamp: new Date().toISOString()
      };
      this.spec = { ...next };
      this.DARKNESS_CEILING = Number(next.darknessCeiling);
      activeRuleSpec = { ...next };
      return { ok: true, record };
    }

    get obstructionLedger() {
      return this.skorokhod.obstructionLedger.slice();
    }

    getObstructionLedger() {
      return this.skorokhod.obstructionLedger.slice();
    }

    clearObstructionLedger() {
      this.skorokhod.clearObstructionLedger();
    }
  }

  const toposGuard = new BrowserToposGuard();
  window.BrowserToposGuard = BrowserToposGuard;
  window.BrowserSkorokhodTracker = BrowserSkorokhodTracker;
  window.ParetoProviderRouter = ParetoProviderRouter;
  window.LumenToposGuard = toposGuard;
})();
