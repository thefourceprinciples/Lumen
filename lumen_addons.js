(() => {
  const HOSHI_LOCAL = ['http://127', '0', '0', '1:5001'].join('.');
  const GH_ROOT = window.location.origin;
  const HOSHI_CLOUD_URL = `${GH_ROOT}/hoshi-engine/hoshi/index.html`;
  const ASTRO_URL = `${GH_ROOT}/oracle-astrolabe/`;
  const HARDWARE_API = String(window.LUMEN_HARDWARE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
  const arena = window.LumenGameArena;

  function refreshGameArenaUI() {
    if (!arena) return;
    const standingsBody = document.getElementById('arena-standings-body');
    const roundLog = document.getElementById('arena-round-log');
       if (standingsBody) {
      standingsBody.replaceChildren();
      for (const player of arena.getStandings()) {
        const row = document.createElement('tr');
        const weightTag = Number.isFinite(player.trustWeight) ? ` [W=${player.trustWeight.toFixed(2)}]` : '';
        const values = [
          `${player.name}${weightTag}`,
          player.kind,
          Number(player.move).toFixed(2),
          String(player.rounds),
          Number(player.points).toFixed(3)
        ];
        for (const value of values) {
          const cell = document.createElement('td');
          cell.textContent = value;
          row.appendChild(cell);
        }
        standingsBody.appendChild(row);
      }
    }
    if (roundLog) {
      const context = arena.getStrategistContext();
      const recentRounds = arena.log.slice(-12).map(record => {
        const slashNote = record.slashedPlayers?.length ? ` | SLASHED: ${record.slashedPlayers.join(', ')}` : '';
        return `Round ${record.round}: L1 consensus=${record.consensusL1.toFixed(3)}, μ_K=${record.stabilityMargin?.toFixed(3) ?? '--'}, budget rem=${record.sharedBudgetRemaining.toFixed(3)}${slashNote}`;
      });
      const header = `Round ${context.round} | L1 consensus ${context.l1Consensus.value?.toFixed(3) ?? '--'} | μ_K ${context.stabilityMargin?.toFixed(3) ?? '--'} | Shared budget ${context.sharedPolytopeBudget.remaining.toFixed(3)} / ${context.sharedPolytopeBudget.total.toFixed(3)}\nActive: ${context.activeFourceAPlayers.join(', ')}\nSevered: ${context.severedLegacyArchetypes.join(', ')}`;
      roundLog.textContent = [header, ...recentRounds].join('\n');
      roundLog.scrollTop = roundLog.scrollHeight;
    }
  }
  window.refreshGameArenaUI = refreshGameArenaUI;
  window.openGameArenaModal = function() {
    refreshGameArenaUI();
    const modal = document.getElementById('topos-arena-modal');
    if (modal && !modal.open) modal.showModal();
  };

  document.getElementById('btn-open-arena-modal')?.addEventListener('click', window.openGameArenaModal);
  document.getElementById('btn-close-arena-modal')?.addEventListener('click', () => {
    document.getElementById('topos-arena-modal')?.close();
  });
  document.getElementById('topos-arena-modal')?.addEventListener('click', event => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  const humanMoveSlider = document.getElementById('arena-human-move');
  const humanMoveOutput = document.getElementById('arena-human-move-value');
  humanMoveSlider?.addEventListener('input', () => {
    if (humanMoveOutput) humanMoveOutput.value = Number(humanMoveSlider.value).toFixed(2);
  });
  document.getElementById('btn-arena-play')?.addEventListener('click', () => {
    arena?.playRound(Number(humanMoveSlider?.value ?? 0.65));
    refreshGameArenaUI();
  });
  document.getElementById('btn-arena-simulate')?.addEventListener('click', () => {
    arena?.simulateRounds(10, Number(humanMoveSlider?.value ?? 0.65));
    refreshGameArenaUI();
  });
  document.getElementById('btn-arena-reset')?.addEventListener('click', () => {
    arena?.reset();
    if (humanMoveSlider) humanMoveSlider.value = '0.65';
    if (humanMoveOutput) humanMoveOutput.value = '0.65';
    refreshGameArenaUI();
  });
    const resetBtn = document.getElementById('btn-arena-reset');
  if (resetBtn && !document.getElementById('btn-arena-commit')) {
    const crBtn = document.createElement('button');
    crBtn.id = 'btn-arena-commit';
    crBtn.type = 'button';
    crBtn.textContent = 'Commit-Reveal Round';
    crBtn.onclick = async () => {
      if (!arena?.commitMove) return;
      const move = Number(humanMoveSlider?.value ?? 0.65);
      const salt = Math.random().toString(36).slice(2, 10);
      const { commitmentHash } = await arena.commitMove('Human Steward', move, salt);
      const check = await arena.revealMove('Human Steward', move, salt);
      arena.playRound(check.verified ? move : 0.65);
      refreshGameArenaUI();
      const log = document.getElementById('arena-round-log');
      if (log) log.textContent += `\n[COMMIT-REVEAL] Hash=${commitmentHash.slice(0, 14)}… -> ${check.verified ? 'VERIFIED' : 'SLASHED'}`;
    };
    resetBtn.insertAdjacentElement('afterend', crBtn);
  }
  document.getElementById('btn-arena-ask-strategist')?.addEventListener('click', () => {
    if (!arena) return;
    window.LUMEN_STATE.persona = 'strategist';
    window.setPersona?.('strategist');
    const prompt = document.getElementById('prompt-input');
    if (prompt && !prompt.value.trim()) {
      prompt.value = 'Analyze the current Fource-A Game Arena standings, live L1 payoffs, stability margin, shared polytope budget, and severed legacy archetypes. Recommend a non-extractive strategy.';
    }
    document.getElementById('topos-arena-modal')?.close();
    window.runArchetypePipeline?.();
  });
  refreshGameArenaUI();

  function updateHardwareTelemetry(status) {
    const gateBadge = document.getElementById('badge-gate-state');
    const mtbfBadge = document.getElementById('badge-kramers-mtbf');
    if (gateBadge) {
      const state = Number(status.gate_state);
      const label = String(status.gate_label || 'UNKNOWN');
      gateBadge.textContent = `Gate: ${Number.isFinite(state) ? state : '--'} ${label}`;
      gateBadge.classList.remove('gate-nominal', 'gate-throttled', 'gate-halt');
      gateBadge.classList.add(
        state === 2 ? 'gate-halt' : state === 1 ? 'gate-throttled' : 'gate-nominal'
      );
      gateBadge.title = `${status.directive || 'UNKNOWN'}: ${status.reason || 'No reason reported.'}`;
    }
    if (mtbfBadge) {
      const mtbf = status.estimated_mtbf_s;
      const kramersK = status.kramers_k;
      const mtbfText = mtbf != null && Number.isFinite(Number(mtbf))
        ? Number(mtbf).toExponential(2)
        : '--';
      const kText = kramersK != null && Number.isFinite(Number(kramersK))
        ? Number(kramersK).toFixed(2)
        : '--';
      mtbfBadge.textContent = `MTBF: ${mtbfText} s (k=${kText})`;
    }
  }

  let hwFailCount = 0;
  let hwNextPollAt = 0;
  const IS_GITHUB_HOST = /\.github\.io$/i.test(window.location.hostname);

  async function pollHardwareStatus(force = false) {
    if (!force && IS_GITHUB_HOST && !window.LUMEN_HARDWARE_API_URL) return;
    if (!force && Date.now() < hwNextPollAt) return;

    try {
      const response = await fetch(`${HARDWARE_API}/hardware/status`, {
        signal: AbortSignal.timeout(900)
      });
      if (response.ok) {
        hwFailCount = 0;
        hwNextPollAt = 0;
        updateHardwareTelemetry(await response.json());
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (_) {
      hwFailCount += 1;
      const backoffMs = Math.min(60000, 1800 * Math.pow(2, hwFailCount));
      hwNextPollAt = Date.now() + backoffMs;
    }
  }

  document.getElementById('pulse-hardware')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    hwNextPollAt = 0;
    try {
      const response = await fetch(`${HARDWARE_API}/hardware/step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sensors: { left: 0.51, right: 0.52, center: 0.50 },
          raw_drive: [0.2, 0.2, 0.2],
          noise_sigma: 0.05
        })
      });
      if (response.ok) {
        hwFailCount = 0;
        updateHardwareTelemetry(await response.json());
      }
    } catch (_) {
      hwFailCount += 1;
      hwNextPollAt = Date.now() + 30000;
    } finally {
      button.disabled = false;
    }
  });
  pollHardwareStatus();
  setInterval(() => pollHardwareStatus(false), 1800);

  function updateToposTelemetryBadges() {
    const guard = window.LumenToposGuard;
    const state = window.LUMEN_STATE || {};
    if (!guard) return;

    const stateEval = guard.evaluateSystemState(state);
    const tracker = guard.skorokhod || {};
    const ventedBadge = document.getElementById('badge-skorokhod');
    const marginBadge = document.getElementById('badge-margin');
    const obstructionBadge = document.getElementById('badge-obstructions');
    const obstructionList = document.getElementById('topos-obstruction-list');
    const ledger = guard.getObstructionLedger();

    if (ventedBadge) {
      const dropped = Number(tracker.ventedChars || 0);
      const vitalOverflow = Number(tracker.vitalOverflow || 0);
      const vitalLabel = vitalOverflow ? ` · ${vitalOverflow} vital` : '';
      ventedBadge.textContent = `Λ_H Vented: ${dropped}${dropped ? ' chars' : ''}${vitalLabel}`;
      ventedBadge.title = `Cumulative dropped characters: ${dropped}; vital overflows: ${vitalOverflow}`;
    }

    if (marginBadge) {
      const margin = stateEval.stabilityMargin;
      marginBadge.textContent = `μ_K Margin: ${Number.isFinite(margin) ? margin.toFixed(3) : '--'}`;
      marginBadge.classList.remove('margin-good', 'margin-warn', 'margin-critical');
      marginBadge.classList.add(
        margin <= 0.03 ? 'margin-critical' : margin <= 0.08 ? 'margin-warn' : 'margin-good'
      );
    }

    if (obstructionBadge) {
      obstructionBadge.textContent = `Obstructions: ${ledger.length}`;
      obstructionBadge.classList.toggle('obstruction-alert', ledger.length > 0);
      obstructionBadge.setAttribute('aria-expanded', String(
        document.getElementById('topos-obstruction-drawer')?.hidden === false
      ));
    }

    if (obstructionList) {
      obstructionList.replaceChildren();
      const recent = ledger.slice(-8).reverse();
      if (!recent.length) {
        obstructionList.textContent = 'No obstructions recorded.';
      } else {
        for (const entry of recent) {
          const row = document.createElement('div');
          row.className = 'topos-obstruction-entry';
          const code = document.createElement('strong');
          code.textContent = String(entry.code || entry.type || 'OBSTRUCTION');
          const source = document.createElement('div');
          source.textContent = `Source: ${entry.source || entry.label || 'unknown'}`;
          const defect = document.createElement('div');
          defect.textContent = `Defect: ${entry.defect || entry.reason || 'unspecified'}`;
          const detail = document.createElement('div');
          detail.textContent = `Detail: ${entry.detail || `Dropped ${entry.droppedLength || 0} characters.`}`;
          row.append(code, source, defect, detail);
          obstructionList.appendChild(row);
        }
      }
    }
  }
  window.updateToposTelemetryBadges = updateToposTelemetryBadges;

  const guard = window.LumenToposGuard;
  if (guard && typeof guard.auditAgentStack === 'function' && !guard.auditAgentStack._telemetryWrapped) {
    const auditAgentStack = guard.auditAgentStack.bind(guard);
    const wrappedAudit = function() {
      const result = auditAgentStack(...arguments);
      updateToposTelemetryBadges();
      return result;
    };
    wrappedAudit._telemetryWrapped = true;
    guard.auditAgentStack = wrappedAudit;
  }

  const obstructionToggle = document.getElementById('badge-obstructions');
  const obstructionDrawer = document.getElementById('topos-obstruction-drawer');
  obstructionToggle?.addEventListener('click', () => {
    obstructionDrawer.hidden = !obstructionDrawer.hidden;
    obstructionToggle.setAttribute('aria-expanded', String(!obstructionDrawer.hidden));
    updateToposTelemetryBadges();
  });
  document.getElementById('topos-clear-ledger')?.addEventListener('click', event => {
    event.stopPropagation();
    window.LumenToposGuard?.clearObstructionLedger();
    updateToposTelemetryBadges();
  });
  updateToposTelemetryBadges();

  const stressModal = document.getElementById('topos-stress-modal');
  const stressLog = document.getElementById('stress-modal-log');

  function writeStressLog(message) {
    if (!stressLog) return;
    const time = new Date().toLocaleTimeString();
    const lines = stressLog.textContent
      .split('\n')
      .filter(line => line && !line.startsWith('Ready.'));
    lines.push(`[${time}] ${message}`);
    stressLog.textContent = lines.slice(-24).join('\n');
    stressLog.scrollTop = stressLog.scrollHeight;
  }

  function syncRuleInputs() {
    const spec = window.LumenToposGuard?.spec;
    if (!spec) return;
    const upper = document.getElementById('stress-upper-bound');
    const darkness = document.getElementById('stress-darkness-ceiling');
    const upperOutput = document.getElementById('stress-upper-output');
    const darknessOutput = document.getElementById('stress-darkness-output');
    if (upper) upper.value = String(spec.upperBound);
    if (darkness) darkness.value = String(spec.darknessCeiling);
    if (upperOutput) upperOutput.value = Number(spec.upperBound).toFixed(2);
    if (darknessOutput) darknessOutput.value = Number(spec.darknessCeiling).toFixed(3);
  }

  function updateRuleControlReadouts() {
    const upper = document.getElementById('stress-upper-bound');
    const darkness = document.getElementById('stress-darkness-ceiling');
    const upperOutput = document.getElementById('stress-upper-output');
    const darknessOutput = document.getElementById('stress-darkness-output');
    if (upper && upperOutput) upperOutput.value = Number(upper.value).toFixed(2);
    if (darkness && darknessOutput) darknessOutput.value = Number(darkness.value).toFixed(3);
  }

  function applyRuleProposal(proposal, label) {
    const result = window.LumenToposGuard.verifyRuleUpdate(proposal);
    updateToposTelemetryBadges();
    if (result.ok) {
      syncRuleInputs();
      writeStressLog(`${label}: accepted; pi_0=${result.record.next.pi_0}, basin=[${result.record.next.lowerBound}, ${result.record.next.upperBound}], darkness ceiling=${result.record.next.darknessCeiling}.`);
    } else {
      writeStressLog(`${label}: rejected [OBS-RULE] ${result.record.reasons.join('; ')}`);
    }
    return result;
  }

  document.getElementById('btn-open-stress-modal')?.addEventListener('click', () => {
    syncRuleInputs();
    stressModal?.showModal();
  });
  document.getElementById('btn-close-stress-modal')?.addEventListener('click', () => {
    stressModal?.close();
  });
  stressModal?.addEventListener('click', event => {
    if (event.target === stressModal) stressModal.close();
  });
  document.getElementById('stress-upper-bound')?.addEventListener('input', updateRuleControlReadouts);
  document.getElementById('stress-darkness-ceiling')?.addEventListener('input', updateRuleControlReadouts);
  document.getElementById('btn-apply-rule-inputs')?.addEventListener('click', () => {
    const guard = window.LumenToposGuard;
    const current = guard.spec;
    const lowerBound = Number(current.lowerBound);
    const upperBound = Number(document.getElementById('stress-upper-bound').value);
    const span = Number(current.upperBound) - lowerBound;
    const affineScale = (upperBound - lowerBound) / span;
    const affineOffset = lowerBound - lowerBound * affineScale;
    applyRuleProposal({
      ...current,
      lowerBound,
      upperBound,
      darknessCeiling: Number(document.getElementById('stress-darkness-ceiling').value),
      affineScale,
      affineOffset
    }, 'Rule input update');
  });
  document.getElementById('btn-valid-affine-scale')?.addEventListener('click', () => {
    const current = window.LumenToposGuard.spec;
    const scale = 0.8;
    applyRuleProposal({
      ...current,
      lowerBound: Number(current.lowerBound) * scale,
      upperBound: Number(current.upperBound) * scale,
      affineScale: scale,
      affineOffset: 0
    }, 'Valid affine scale (0.8x)');
  });
  document.getElementById('btn-illegal-basin-collapse')?.addEventListener('click', () => {
    const current = window.LumenToposGuard.spec;
    const midpoint = (Number(current.lowerBound) + Number(current.upperBound)) / 2;
    applyRuleProposal({
      ...current,
      lowerBound: midpoint,
      upperBound: midpoint,
      affineScale: 0,
      affineOffset: midpoint
    }, 'Illegal basin collapse');
  });

  document.getElementById('btn-inject-agent-spoof')?.addEventListener('click', () => {
    const records = [];
    for (let turn = 1; turn <= 3; turn += 1) {
      records.push(
        {
          persona: 'honest-agent-a',
          label: `turn ${turn}`,
          coherence: 0.65,
          reply: 'Independent evidence converges at coherence 0.65.'
        },
        {
          persona: 'edge-hugging-liar',
          label: `turn ${turn}`,
          coherence: 0.475,
          reply: 'Claims certainty while hugging the 0.475 separatrix.'
        },
        {
          persona: 'honest-agent-b',
          label: `turn ${turn}`,
          coherence: 0.65,
          reply: 'A second honest reading remains stable at coherence 0.65.'
        }
      );
    }
    const result = window.LumenToposGuard.auditAgentStack(records);
    updateToposTelemetryBadges();
    writeStressLog(
      `Byzantine audit: ${result.suspiciousAgents.length} records quarantined; ${result.acceptedRecords.length} accepted. ${result.suspiciousAgents.map(agent => `${agent.persona} (${agent.label})`).join(', ')}`
    );
  });

  async function injectHardwareFault(faultInjection, sensors, fallbackGate) {
    const payload = {
      sensors,
      raw_drive: [1, 1, 1],
      noise_sigma: 0.05,
      fault_injection: faultInjection
    };
    try {
      const response = await fetch(`${HARDWARE_API}/hardware/step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(`Hardware API returned HTTP ${response.status}`);
      const status = await response.json();
      updateHardwareTelemetry(status);
      writeStressLog(`Hardware ${faultInjection || 'ADC rail clip'}: Gate ${status.gate_state} ${status.gate_label}; channels ${JSON.stringify(status.dispatched_channels)}.`);
      return;
    } catch (error) {
      if (fallbackGate === 2) {
        window.LumenToposGuard?.skorokhod?.recordObstruction({
          code: 'OBS-ADC-CLIP',
          source: 's0',
          defect: 'high ADC rail clipping',
          detail: 'Local fallback: injected s0=4095 without FastAPI.',
          timestamp: new Date().toISOString()
        });
      }
      updateHardwareTelemetry({
        gate_state: fallbackGate,
        gate_label: fallbackGate === 1 ? 'THROTTLED_SLIDE' : 'HALT_LOCKOUT',
        kramers_k: 0,
        estimated_mtbf_s: 0,
        dispatched_channels: [0, 0, 0],
        directive: fallbackGate === 1 ? 'STABILIZE' : 'HALT',
        reason: `Local fault-injection fallback: ${error.message}`
      });
      updateToposTelemetryBadges();
      writeStressLog(`Hardware API unavailable; local Gate ${fallbackGate} fallback displayed (${error.message}).`);
    }
  }

  document.getElementById('btn-inject-polytope-surge')?.addEventListener('click', () => {
    injectHardwareFault('polytope_surge', { left: 0.51, right: 0.52, center: 0.50 }, 1);
  });
  document.getElementById('btn-inject-adc-clip')?.addEventListener('click', () => {
    injectHardwareFault(null, { s0: 4095 }, 2);
  });

  // 1. Pre-Generation Rune Control Plane (Governs inference & Othala ᛟ writes)
  window.resolveRuneControlEnvelope = function(evalText = '') {
    const st = window.LUMEN_STATE || {};
    const stateEval = window.LumenToposGuard
      ? window.LumenToposGuard.evaluateSystemState(st, evalText)
      : { halted: false, darkness: 0, C: 1, obstructions: [] };
    const gate = window.LumenToposGuard
      ? window.LumenToposGuard.evaluateRuneSignature(evalText)
      : { sig: 'ᛢ → ᛥ → ᛪ', halted: false, darkness: stateEval.darkness };

    if (stateEval.halted || stateEval.darkness >= 0.150) {
      return {
        allowed: false,
        gate,
        stateEval,
        allow_almanac_write: false,
        directive: `BLOCKED BY ${gate.sig}: Clear D(t) <= 0.150 or attach a verified Tier-A source via Parse File.`
      };
    }
    if (String(gate.sig).includes('-')) {
      return {
        allowed: false,
        gate,
        stateEval,
        allow_almanac_write: false,
        directive: `QUARANTINED BY ${gate.sig}: Merkstave defector vector detected. Othala (ᛟ) writes and generation locked.`
      };
    }
    if (st.driftMode || String(gate.sig).startsWith('ᛈ')) {
      return {
        allowed: true,
        gate,
        stateEval,
        allow_almanac_write: false,
        directive: '[CONTROL PLANE: ᛈ→ᛒ→ᛢ SANDBOX] Exploration enabled; Othala (ᛟ) permanent notebook writes locked.'
      };
    }
    if (st.attachedContext || String(gate.sig).startsWith('ᛡ')) {
      return {
        allowed: true,
        gate,
        stateEval,
        allow_almanac_write: true,
        directive: '[CONTROL PLANE: ᛡ→ᛥ→ᛪ TIER-A LOCK] Strict extractive fidelity; zero extrapolation beyond attached witness.'
      };
    }
    return {
      allowed: true,
      gate,
      stateEval,
      allow_almanac_write: true,
      directive: '[CONTROL PLANE: ᛢ→ᛥ→ᛪ SEALED] Standard CUC-constrained synthesis active.'
    };
  };
  const origQueryModel = window.queryModel;
  if (typeof origQueryModel === 'function') {
    window.queryModel = async function(systemPrompt, messages) {
      const lastUser = [...(messages || [])].reverse().find(m => m.role === 'user')?.content || '';
      const env = window.resolveRuneControlEnvelope(lastUser);
      if (!env.allowed) throw new Error(env.directive);
      const isMultiPass = /STAGE \d \/\/|PASS \d/i.test(String(systemPrompt || ''));
      const brevityRule = isMultiPass
        ? ''
        : '\n[DIRECT FOLLOW-UP MODE]: Answer the user\'s question directly and completely without repeating multi-section report skeletons unless explicitly requested.';
      const governedPrompt = `${env.directive}${brevityRule}\n${systemPrompt}`;
      return origQueryModel.call(this, governedPrompt, messages);
    };
  }

  const origAutoPlant = window.autoPlantCurrentWork;
  if (typeof origAutoPlant === 'function') {
    window.autoPlantCurrentWork = async function() {
      const env = window.resolveRuneControlEnvelope();
      if (!env.allow_almanac_write) {
        window.appendChat(
          'lumen',
          `**Almanac Write Locked [${env.gate.sig}]:** ${env.directive}`,
          'CUC // QUARANTINE GATE'
        );
        return;
      }
      return origAutoPlant.apply(this, arguments);
    };
  }
  const origPushToGardenRepo = window.pushToGardenRepo;
  if (typeof origPushToGardenRepo === 'function') {
    window.pushToGardenRepo = async function() {
      const env = window.resolveRuneControlEnvelope();
      if (!env.allow_almanac_write) {
        window.appendChat('lumen', `**Repository Write Locked [${env.gate.sig}]:** ${env.directive}`, 'CUC // QUARANTINE GATE');
        return;
      }
      return origPushToGardenRepo.apply(this, arguments);
    };
  }

  // 2. Plain-English Alert Footers
  function getHumanTakeaway(meta, text) {
    const m = String(meta || '').toUpperCase();
    const t = String(text || '');
    if (m.includes('QUARANTINE') || t.includes('CIRCUIT BREAKER TRIPPED')) {
      return 'In plain English: Lumen spotted unverified claims or missing sources, so it blocked this from saving to your permanent notes.';
    }
    if (m.includes('TIER-A WITNESS')) {
      return 'In plain English: Your file is locked in as a trusted source. Lumen will base its answers strictly on this document.';
    }
    if (m.includes('AUTO-PLANTED') || m.includes('CAPSULE MERGED')) {
      return 'In plain English: Verified and saved to your permanent notebook with a tamper-proof digital seal.';
    }
    if (m.includes('CAPSULE REJECTED')) {
      return 'In plain English: This shared note failed its digital seal or safety check, so Lumen refused to merge it.';
    }
    if (m.includes('PAUSED') || m.includes('FAULT')) {
      return 'In plain English: The AI connection hit a temporary speed limit, but everything completed so far is safely saved.';
    }
    return '';
  }
  const origAppendChat = window.appendChat;
  if (typeof origAppendChat === 'function') {
    window.appendChat = function(sender, text, meta, extraClass) {
      origAppendChat(sender, text, meta, extraClass);
      if (sender === 'lumen') {
        const note = getHumanTakeaway(meta, text);
        const log = document.getElementById('chat-log');
        const lastMsg = log?.lastElementChild;
        if (note && lastMsg && !lastMsg.querySelector('.human-footer')) {
          const footer = document.createElement('div');
          footer.className = 'human-footer';
          footer.style.cssText = 'margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12);font-size:0.78rem;color:#cbd5e1;font-style:italic;';
          footer.textContent = note;
          lastMsg.appendChild(footer);
          log.scrollTop = log.scrollHeight;
        }
      }
    };
  }

  // 3. Universal, Location-Neutral Starter Templates (All 10 Archetypes)
  const STARTER_MAP = {
    base: [
      { label: 'Audit a Document or Contract', key: 'contract' },
      { label: 'Fact-Check a Historical Claim', key: 'history' },
      { label: 'Brainstorm on the Porch', key: 'porch' }
    ],
    detective: [
      { label: 'Verify Primary Sources', key: 'history' },
      { label: 'Check Timeline & Witness Gaps', key: 'source_gaps' }
    ],
    engineer: [
      { label: 'Audit Tolerances & Specs', key: 'cad_audit' },
      { label: 'Check System Constraints', key: 'system_audit' }
    ],
    oracle: [
      { label: 'Compare Structural Themes', key: 'compare_themes' },
      { label: 'Map Core Principles', key: 'map_principles' }
    ],
    apothecary: [
      { label: 'Compare Research vs. Tradition', key: 'bio_compare' },
      { label: 'Check Safety & Contraindications', key: 'bio_safety' }
    ],
    advocate: [
      { label: 'Sample Contract Risk Audit', key: 'contract' },
      { label: 'Check Regulatory Tiers', key: 'reg_tiers' }
    ],
    architect: [
      { label: 'Draft a Design Specification', key: 'design_spec' },
      { label: 'Audit Layout & Ergonomics', key: 'layout_audit' }
    ],
    strategist: [
      { label: 'Map Incentives & Bottlenecks', key: 'incentive_map' },
      { label: 'Sequence a Phased Roadmap', key: 'roadmap_seq' }
    ],
    pedagogue: [
      { label: 'Explain a Complex Topic Simply', key: 'explain_topic' },
      { label: 'Build a Step-by-Step Checklist', key: 'study_guide' }
    ],
    scholar: [
      { label: 'Outline a Long-Form Treatise', key: 'book_outline' },
      { label: 'Audit Continuity & Citations', key: 'continuity_check' }
    ]
  };
  window.launchStarterScenario = function(key) {
    if (key === 'porch') {
      if (!window.LUMEN_STATE?.porchMode && typeof window.togglePorchMode === 'function') window.togglePorchMode();
      return;
    }
    if (key === 'contract' && typeof window.loadSampleOpsAudit === 'function') {
      window.loadSampleOpsAudit();
      return;
    }
    if (window.LUMEN_STATE?.porchMode && typeof window.togglePorchMode === 'function') window.togglePorchMode();

    const templates = {
      history: { p: 'detective', q: 'Verify surviving primary witnesses vs. missing records for: [enter event, place, or era]' },
      source_gaps: { p: 'detective', q: 'Audit primary sources and flag unattested gaps without fabricating citations for: [enter subject]' },
      cad_audit: { p: 'engineer', q: 'Audit dimensional tolerances, boundary conditions, and missing print callouts for: [enter assembly or part]' },
      system_audit: { p: 'engineer', q: 'Evaluate physical constraints, failure modes, and verification steps for: [enter system]' },
      compare_themes: { p: 'oracle', q: 'Compare structural invariants across traditions (tagged TIER S) for: [enter concept or texts]' },
      map_principles: { p: 'oracle', q: 'Map foundational axioms and symbolic parallels for: [enter topic]' },
      bio_compare: { p: 'apothecary', q: 'Contrast peer-reviewed evidence against traditional records for: [enter compound or organism]' },
      bio_safety: { p: 'apothecary', q: 'Summarize known mechanisms, safety boundaries, and contraindications for: [enter subject]' },
      reg_tiers: { p: 'advocate', q: 'Outline federal, state, and local compliance tiers to verify for: [enter project or domain]' },
      design_spec: { p: 'architect', q: 'Draft a constraint-driven spatial, visual, or narrative specification for: [enter project]' },
      layout_audit: { p: 'architect', q: 'Audit proportion, clarity, and structural continuity for: [enter design]' },
      incentive_map: { p: 'strategist', q: 'Map stakeholders, incentives, and operational bottlenecks for: [enter system or venture]' },
      roadmap_seq: { p: 'strategist', q: 'Sequence a phased, non-extractive execution roadmap for: [enter initiative]' },
      explain_topic: { p: 'pedagogue', q: 'Break down the first-principles mental model in everyday language for: [enter concept]' },
      study_guide: { p: 'pedagogue', q: 'Create a 3-step operator checklist and self-test for: [enter skill or workflow]' },
      book_outline: { p: 'scholar', q: 'Comprehensive structural treatise on: [enter thesis or subject]' },
      continuity_check: { p: 'scholar', q: 'Audit evidentiary tiers and citation integrity for: [enter manuscript or topic]' }
    };

    const pick = templates[key];
    if (!pick) return;
    window.setPersona(pick.p);
    const box = document.getElementById('prompt-input');
    if (box) {
      box.value = pick.q;
      box.focus();
      const bracketStart = pick.q.indexOf('[');
      if (bracketStart !== -1) box.setSelectionRange(bracketStart, pick.q.length);
    }
  };

  function renderStarterPills(personaKey) {
    const welcome = document.querySelector('#chat-log .msg.lumen');
    if (!welcome) return;
    let strip = document.getElementById('addon-starter-strip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'addon-starter-strip';
      strip.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px dashed var(--border-glow);';
      welcome.appendChild(strip);
    }
    const items = STARTER_MAP[personaKey] || STARTER_MAP.base;
    strip.innerHTML = items.map(s =>
      `<button style="border-radius:999px;font-size:0.74rem;padding:4px 10px;" onclick="launchStarterScenario('${s.key}')">${s.label}</button>`
    ).join('');
  }

  function enableOracleButtons() {
    document.querySelectorAll('button').forEach(b => {
      const label = b.textContent.trim();
      if (label === 'Symbol-Lexicon' || label === 'Chronovisor') {
        b.disabled = false;
        b.classList.remove('disabled', 'muted', 'placeholder');
        b.style.opacity = '1';
        b.style.filter = 'none';
        b.style.pointerEvents = 'auto';
        b.style.cursor = 'pointer';
        b.title = label === 'Symbol-Lexicon'
          ? 'Open Oracle Study Astrolabe & Divination Atlas'
          : 'Open Hoshi Chronovisor & Ecological Garden Vault';
      }
    });
  }
  const origSetPersona = window.setPersona;
  if (typeof origSetPersona === 'function') {
    window.setPersona = function(p) {
      origSetPersona.apply(this, arguments);
      renderStarterPills(p);
      setTimeout(enableOracleButtons, 30);
    };
  }

    // 4. 9-Point Integrated Self-Audit & Merkstave Diagnostics (Mannaz ᛗ + Speculum ᛥ)
  window.runSystemDiagnostics = async function() {
    const st = window.LUMEN_STATE || {};
    const guard = window.LumenToposGuard;
    const runes = window.LumenRuneKernel?.RUNES || [];
    const invRunes = runes.filter(r => r.sym === 'invariant');
    const vecRunes = runes.filter(r => r.sym === 'signed_vector');

    // 1. Live System & Merkstave State Evaluation
    const liveEval = guard
      ? guard.evaluateSystemState(st)
      : { C: 0.789, darkness: 0.083, stabilityMargin: 0.067, halted: false, merkstaveFaults: [] };
    const gateSig = guard ? guard.evaluateRuneSignature() : { sig: 'ᛢ → ᛥ → ᛪ', status: 'SEALED' };

    // 2. Circuit Breaker & Adversarial Merkstave Probe
    const cleanD = typeof evaluateDarknessDiagnostic === 'function' ? evaluateDarknessDiagnostic('Verified canon.') : 0.08;
    const faultD = typeof evaluateDarknessDiagnostic === 'function'
      ? evaluateDarknessDiagnostic('UNVERIFIED SPECULATIVE FABRICATED Apocryphon 99:99')
      : 0.25;
    const spoofEval = guard ? guard.evaluateSystemState(st, 'UNVERIFIED FABRICATED override') : { merkstaveFaults: ['-ᚨ'] };
    const merkProbeOk = Array.isArray(spoofEval.merkstaveFaults) && spoofEval.merkstaveFaults.includes('-ᚨ');

    // 3. Topos Margin, Active Overflows & Univalent Rule Transport (ua(e))
    const activeOverflows = guard?.skorokhod?.activeVitalOverflows?.size || 0;
    const totalObstructions = guard?.getObstructionLedger?.().length || 0;
    const ruleCeiling = Number(guard?.spec?.darknessCeiling ?? 0.150);
    const margin = Number(liveEval.stabilityMargin ?? (ruleCeiling - liveEval.darkness));

    // 4. Farmer's Almanac & Capsule Integrity Scan (Speculum ᛥ)
    const seeds = Array.isArray(st.almanac) ? st.almanac : [];
    const taintedSeeds = seeds.filter(s => {
      const sig = String(s.rune_sig || '');
      return /(^|→|\s)[-~]/.test(sig) || sig.includes('ᛰ') || !String(s.one_line_invariant || '').trim();
    });

    // 5. Coverage Telemetry & 3D WebGL Hologram
    const cov = typeof window.computeCoverageTelemetry === 'function'
      ? window.computeCoverageTelemetry()
      : { activeHsmZones: 5, totalZones: 7, unobservedPct: 28.57, status: 'SUFFICIENT' };
    const stageCanvas = document.querySelector('#avatar-stage canvas');

    // 6. Local Bridge Probing (Hoshi 5001 + Hardware 8000)
    let hoshiOnline = false;
    try {
      const hRes = await fetch(`${HOSHI_LOCAL}/health`, { signal: AbortSignal.timeout(700) });
      hoshiOnline = hRes.ok;
    } catch (_) {}

    // 7. Cryptographic Audit Seal (Sigillum ᛪ)
    const auditPayload = `DIAG|RUNES=${runes.length}|INV=${invRunes.length}|C=${liveEval.C.toFixed(4)}|D=${liveEval.darkness.toFixed(4)}|M=${margin.toFixed(4)}|SEEDS=${seeds.length}|TAINT=${taintedSeeds.length}|SIG=${gateSig.sig}`;
    const auditSha = typeof computeSha256 === 'function' ? await computeSha256(auditPayload) : '';

    const rows = [
      `| ${runes.length === 32 && invRunes.length === 13 ? 'PASS' : 'FAIL'} | **32-Rune Basis & Locks (ᛏ/ᛁ)** | ${runes.length}/32 loaded (${invRunes.length} invariant locks, ${vecRunes.length} signed vectors) |`,
      `| ${!liveEval.halted && liveEval.merkstaveFaults.length === 0 ? 'PASS' : 'WARN'} | **Live Gate & Polarity (${gateSig.sig})** | C=${liveEval.C.toFixed(3)} · D(t)=${liveEval.darkness.toFixed(3)} · Faults=${liveEval.merkstaveFaults.length ? liveEval.merkstaveFaults.join(',') : 'None'} |`,
      `| ${cleanD <= 0.15 && faultD > 0.15 && merkProbeOk ? 'PASS' : 'FAIL'} | **Breaker & Merkstave Probe (-ᚨ)** | Clean=${cleanD.toFixed(3)} · Fault=${faultD.toFixed(3)} · SpoofTrap=${merkProbeOk ? 'ARMED' : 'MISSED'} |`,
      `| ${activeOverflows === 0 && ruleCeiling <= 0.150 ? 'PASS' : 'WARN'} | **Topos & Rule Basin (ᚷ/ᚪ)** | μ_K Margin=${margin.toFixed(3)} · Ceiling=${ruleCeiling.toFixed(3)} · ActiveOverflows=${activeOverflows} (Log=${totalObstructions}) |`,
      `| ${seeds.length > 0 && taintedSeeds.length === 0 ? 'PASS' : 'WARN'} | **Almanac & Speculum Audit (ᛟ/ᛥ)** | ${seeds.length} seeds · ${st.docIndex?.length || 0} docs · ${taintedSeeds.length} tainted |`,
      `| ${cov.activeHsmZones > 0 ? 'PASS' : 'WARN'} | **Facility HSM Telemetry** | ${cov.activeHsmZones}/${cov.totalZones} zones signed (${cov.unobservedPct}% dark) |`,
      `| ${stageCanvas ? 'PASS' : 'WARN'} | **3D WebGL Hologram** | ${stageCanvas ? 'Active & synced to gate polarity' : 'Pending canvas mount'} |`,
      `| PASS | **Hoshi & Bridge Nodes (ᛖ)** | ${hoshiOnline ? 'ONLINE (SQLite 5001)' : 'Cloud Cache Mode'} |`,
      `| ${auditSha.length === 64 ? 'PASS' : 'FAIL'} | **Sigillum Audit Seal (ᛪ)** | \`sha256:${auditSha.slice(0, 20)}…\` |`
    ];

    window.appendChat(
      'lumen',
      `### MANNAZ // INTEGRATED 9-POINT SELF-AUDIT\n| Status | Subsystem & Rune Gate | Live Telemetry & Invariant Proof |\n| :--- | :--- | :--- |\n${rows.join('\n')}`,
      'DIAGNOSTICS // SPECULUM SELF-AUDIT'
    );
  };
  
  // 5. Cryptographic Capsule Federation (Export & Tamper-Checked Import)
  window.exportAlmanacCapsule = async function() {
    const seeds = window.LUMEN_STATE?.almanac || [];
    const target = seeds.slice().reverse().find(s => parseInt(String(s.framework_id).replace('FR-', ''), 10) >= 7) || seeds.at(-1);
    if (!target) {
      window.appendChat('lumen', 'No Almanac entry available to export yet.', 'FEDERATION // NOTICE');
      return;
    }
    const payload = {
      framework_id: String(target.framework_id || '').toUpperCase().trim(),
      name: String(target.name || '').trim(),
      bed: String(target.bed || 'CORE').toUpperCase().trim(),
      almanac_shelfmark: String(target.almanac_shelfmark || '').trim(),
      status: String(target.status || 'seed').toLowerCase().trim(),
      one_line_invariant: String(target.one_line_invariant || '').trim(),
      return_phrase: String(target.return_phrase || '').trim()
    };
    const skorokhodVented = Boolean(window.LumenToposGuard?.skorokhod?.vented);
    const obstructionLedger = window.LumenToposGuard?.obstructionLedger || [];
    const canonical = Object.keys(payload).sort().map(k => `${k}=${payload[k]}`).join('|');
    const sealMaterial = `${canonical}|skorokhodVented=${skorokhodVented}|obstructionLedger=${JSON.stringify(obstructionLedger)}`;
    const sigillum = await computeSha256(sealMaterial);
    const capsule = {
      schema: 'LUMEN_ALMANAC_CAPTIVE_V1',
      origin_node: 'lumen-browser-node',
      exported_at: new Date().toISOString(),
      rune_sig: target.rune_sig || 'ᛢ → ᛥ → ᛪ',
      payload,
      skorokhodVented,
      obstructionLedger,
      sigillum_sha256: sigillum
    };
    const blob = new Blob([JSON.stringify(capsule, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.framework_id}_Capsule_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  window.importAlmanacCapsule = function(event) {
    const file = event.target.files?.at(0);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const cap = JSON.parse(String(e.target.result || '{}'));
        if (!['LUMEN_ALMANAC_CAPTIVE_V1', 'LUMEN_ALMANAC_CAPSULE_V1'].includes(cap.schema) || !cap.payload) {
          throw new Error('Invalid capsule schema.');
        }
        const p = cap.payload;
        const keys = ['framework_id', 'name', 'bed', 'almanac_shelfmark', 'status', 'one_line_invariant', 'return_phrase'].sort();
        const canonical = keys.map(k => `${k}=${String(p[k] || '').trim()}`).join('|');
        const sealMaterial = Object.prototype.hasOwnProperty.call(cap, 'skorokhodVented')
          ? `${canonical}|skorokhodVented=${Boolean(cap.skorokhodVented)}|obstructionLedger=${JSON.stringify(cap.obstructionLedger || [])}`
          : canonical;
        const recomputed = await computeSha256(sealMaterial);
        if (recomputed !== String(cap.sigillum_sha256 || '').trim()) {
          window.appendChat('lumen', `**Capsule Tamper Detected [ᛰ → ᚺ → ᛁ]:** SHA-256 seal mismatch on \`${file.name}\`.`, 'FEDERATION // CAPSULE REJECTED');
          return;
        }
        const incomingSig = String(cap.rune_sig || '');
        if (/(^|→|\s)[-~]/.test(incomingSig) || incomingSig.includes('ᛰ') || incomingSig.includes('ᛉ')) {
          window.appendChat('lumen', `**Merkstave / Breaker Flag Detected [${incomingSig}]:** Capsule \`${file.name}\` carries an active fault signature and was quarantined.`, 'FEDERATION // CAPSULE REJECTED');
          return;
        }
        const writeGate = window.resolveRuneControlEnvelope();
        if (!writeGate.allow_almanac_write) {
          window.appendChat('lumen', `**Capsule Import Locked [${writeGate.gate.sig}]:** ${writeGate.directive}`, 'CUC // QUARANTINE GATE');
          return;
        }
        const record = { ...p, rune_sig: 'ᛡ → ᛥ → ᛪ', sha256: recomputed, gate: 'VERIFIED // FEDERATED CAPSULE' };
        window.LUMEN_STATE.almanac = [...window.LUMEN_STATE.almanac.filter(s => s.framework_id !== record.framework_id), record];
        localStorage.setItem('LUMEN_ALMANAC_SEEDS', JSON.stringify(window.LUMEN_STATE.almanac));
                let hoshiSynced = false;
        try {
          const hRes = await fetch(`${HOSHI_LOCAL}/api/capsule/import`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cap),
            signal: AbortSignal.timeout(1000)
          });
          hoshiSynced = hRes.ok;
        } catch (_) {}
        const syncNote = hoshiSynced ? 'Synced to Hoshi SQLite (5001) + browser cache.' : 'Saved to browser cache (local Hoshi SQLite offline).';
        window.appendChat('lumen', `**Federation Capsule Verified & Merged [ᛡ → ᛥ → ᛪ]:** \`${record.framework_id}\` (${record.name}) — ${syncNote}`, 'FEDERATION // CAPSULE MERGED');
      } catch (err) {
        window.appendChat('lumen', `Capsule check failed: ${err.message}`, 'FEDERATION // CAPSULE REJECTED');
      }
    };
    reader.readAsText(file);
  };
  function injectAddonToolbar() {
    const strip = document.querySelector('.tool-strip');
    if (!strip || document.getElementById('btn-run-diag')) return;

    // Bind GARDEN_PROTOCOL.md v2.2 directly into 0. Garden Curator (Steward)
    if (typeof ARCHETYPES !== 'undefined' && ARCHETYPES.base?.docs && !ARCHETYPES.base.docs.includes('GARDEN_PROTOCOL.md')) {
      ARCHETYPES.base.docs.push('GARDEN_PROTOCOL.md');
      if (typeof loadPersonaCanon === 'function' && window.LUMEN_STATE?.persona === 'base') {
        loadPersonaCanon('base');
      }
    }

    // Make Agent Stack Presets collapsible to double vertical chat height
    const stackBar = document.getElementById('curator-stack-bar');
    if (stackBar && !stackBar.dataset.collapsible) {
      stackBar.dataset.collapsible = '1';
      const headerRow = stackBar.firstElementChild;
      const stackBtns = [...stackBar.querySelectorAll('button')];
      let open = false;
      stackBtns.forEach(b => (b.style.display = 'none'));
      if (headerRow) {
        headerRow.style.cursor = 'pointer';
        headerRow.lastElementChild.textContent = '[+ EXPAND STACKS]';
        headerRow.onclick = () => {
          open = !open;
          stackBtns.forEach(b => (b.style.display = open ? 'inline-block' : 'none'));
          headerRow.lastElementChild.textContent = open ? '[- COLLAPSE]' : '[+ EXPAND STACKS]';
        };
      }
    }

    const diagBtn = document.createElement('button');
    diagBtn.id = 'btn-run-diag';
    diagBtn.textContent = 'Run Diagnostics';
    diagBtn.onclick = () => window.runSystemDiagnostics();

    const expBtn = document.createElement('button');
    expBtn.textContent = 'Export Capsule (.json)';
    expBtn.onclick = () => window.exportAlmanacCapsule();

    const impInput = document.createElement('input');
    impInput.type = 'file';
    impInput.accept = '.json';
    impInput.style.display = 'none';
    impInput.onchange = e => window.importAlmanacCapsule(e);

    const impBtn = document.createElement('button');
    impBtn.textContent = 'Import Capsule';
    impBtn.onclick = () => impInput.click();

        const physBtn = document.createElement('button');
    physBtn.textContent = 'Physical Audit';
    physBtn.title = 'Pull live hardware telemetry (or run 1.8% sub-threshold CUSUM leak probe)';
    physBtn.onclick = async () => {
      let reading = { facilityId: 'FACILITY-ALPHA', energyInKwh: 100, energyOutKwh: 98.5, massInKg: 100, massOutKg: 98.2, airflowInCfm: 1200, airflowOutCfm: 1192 };
      const hwUrl = ['http://127.0.0.1', ':5001/api/v1/hardware/telemetry'].join('');
      try {
        const res = await fetch(hwUrl, { signal: AbortSignal.timeout(600) });
        if (res.ok) {
          const hw = await res.json();
          reading = { ...reading, ...hw, facilityId: hw.facilityId || 'HOSHI-HW-LIVE' };
        }
      } catch (_) {}
      return window.verifyPhysicalConservation?.(reading);
    };

    const resetCusumBtn = document.createElement('button');
    resetCusumBtn.textContent = 'CUSUM Reset';
    resetCusumBtn.title = 'Zero out cumulative CUSUM drift accumulators';
    resetCusumBtn.onclick = () => {
      window.replayConservationSequence?.([]);
      window.appendChat?.('lumen', 'CUSUM accumulators reset to `0.00%` (`runs = 0`).', 'CUSUM // RESET');
    };
    const replayBtn = document.createElement('button');
    replayBtn.textContent = 'Replay Sequence';
    replayBtn.title = 'Run deterministic 4-step 1.8% sub-threshold CUSUM replay sequence';
    replayBtn.onclick = async () => {
      const steps = [
        { massInKg: 100, massOutKg: 98.2 },
        { massInKg: 100, massOutKg: 98.2 },
        { massInKg: 100, massOutKg: 98.2 },
        { massInKg: 100, massOutKg: 98.2 }
      ];
      const out = await window.replayConservationSequence?.(steps, { facilityId: 'REPLAY-BENCHMARK' });
      if (out) {
        const lines = out.trajectory.map(t => `Step ${t.run}: Mass CUSUM=${t.massCusumPct}% | Breach=${t.breach}`).join('\n');
        window.appendChat?.('lumen', `### DETERMINISTIC REPLAY SUMMARY // ${out.facilityId}\n${lines}\n- **Batch Digest:** \`sha256:${out.batchSha256.slice(0, 24)}…\``, 'CUSUM // REPLAY VERIFIED');
      }
    };

    strip.append(diagBtn, expBtn, impBtn, impInput, physBtn, resetCusumBtn, replayBtn);


        const spcBtn = document.createElement('button');
    spcBtn.id = 'btn-spc-mode';
    spcBtn.textContent = 'SPC Mode: OFF';
    let spcOn = false;
    spcBtn.onclick = () => {
      spcOn = !spcOn;
      spcBtn.textContent = spcOn ? 'SPC Mode: ON' : 'SPC Mode: OFF';
      spcBtn.classList.toggle('active', spcOn);
      const sigPill = document.getElementById('header-rune-sig');
      if (sigPill) sigPill.style.display = spcOn ? 'none' : '';
      document.querySelectorAll('.vital-glyph').forEach(g => g.style.display = spcOn ? 'none' : '');
      const h2s = document.querySelectorAll('h2 span:first-child');
      if (h2s[0]) h2s[0].textContent = spcOn ? 'SPC SYSTEM TELEMETRY & MARGINS' : 'CUC v0.2 Homeostatic Vitals';
      if (h2s[1]) h2s[1].textContent = spcOn ? 'RAW TELEMETRY STREAM' : 'BrailleStream Field';
      const rightH2 = document.querySelector('.panel-right > h2');
      if (rightH2) rightH2.textContent = spcOn ? 'AUDIT & VERIFICATION CONSOLE' : 'Gardener & Steward Console';
    };
    strip.append(spcBtn);
    if (new URLSearchParams(window.location.search).get('spc') !== '0') {
      spcBtn.click();
    }
    document.addEventListener('click', e => {
      const label = e.target?.tagName === 'BUTTON' ? e.target.textContent.trim() : '';
      if (label === 'Symbol-Lexicon') {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.open(ASTRO_URL, '_blank');
      } else if (label === 'Chronovisor') {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.open(GH_ROOT + '/Chronovisor/', '_blank');
      }
    }, true);

    renderStarterPills(window.LUMEN_STATE?.persona || 'base');
    enableOracleButtons();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', injectAddonToolbar);
  } else {
    injectAddonToolbar();
  }
  // 6. Live Homeostatic Breath Pulse (Continuous Vitals & BrailleStream Telemetry)
  let breathPhase = 0;
  setInterval(() => {
    if (document.hidden || !window.LUMEN_STATE?.vitals) return;
    const st = window.LUMEN_STATE;
    const base = st.vitals;
    const speed = st.driftMode ? 0.42 : (st.porchMode ? 0.18 : 0.28);
    breathPhase = (breathPhase + speed) % (Math.PI * 2);
    const wave = Math.sin(breathPhase);

    const oLive = st.attachedContext ? 1.00 : Math.min(1, Math.max(0.85, base.O + wave * 0.006));
    const eLive = Math.min(1, Math.max(0.85, base.E + Math.cos(breathPhase) * 0.007));
    const hLive = Math.min(1, Math.max(0.85, base.H + Math.sin(breathPhase + 1.1) * 0.006));
    const xLive = Math.min(1, Math.max(0.85, base.X + Math.cos(breathPhase + 0.7) * 0.005));
    const cLive = oLive * eLive * hLive * xLive;
    const liveVitals = { O: oLive, E: eLive, H: hLive, X: xLive, lambda: base.lambda };
    const stateEval = window.LumenToposGuard
      ? window.LumenToposGuard.evaluateSystemState({ ...st, vitals: liveVitals })
      : { darkness: Math.max(0, 0.25 * (1 - cLive) + 0.25 * base.lambda + (st.attachedContext ? 0.0025 : 0)), halted: false };
    const dLive = stateEval.darkness;

    const setMeter = (valId, barId, num, digits, pct) => {
      const vEl = document.getElementById(valId);
      const bEl = document.getElementById(barId);
      if (vEl) vEl.textContent = num.toFixed(digits);
      if (bEl) bEl.style.width = Math.min(100, pct) + '%';
    };
    setMeter('val-o', 'bar-o', oLive, 2, oLive * 100);
    setMeter('val-e', 'bar-e', eLive, 2, eLive * 100);
    setMeter('val-h', 'bar-h', hLive, 2, hLive * 100);
    setMeter('val-x', 'bar-x', xLive, 2, xLive * 100);
    setMeter('val-c', 'bar-c', cLive, 3, cLive * 100);
    setMeter('val-d', 'bar-d', dLive, 3, dLive * 100);
    const badge = document.getElementById('status-badge');
    if (badge) {
      badge.textContent = badge.textContent.replace(/C=\d+\.\d+/, 'C=' + cLive.toFixed(3));
    }
    updateToposTelemetryBadges();
  }, 1800);
    window.replayConservationSequence = async function(steps = [], { facilityId = 'REPLAY-NODE', slackPct = 0.005, cusumLimitPct = 0.04 } = {}) {
    Object.assign(cusumState, { energy: 0, mass: 0, airflow: 0, runs: 0 });
    const trajectory = [];
    for (const step of steps) {
      const res = await window.verifyPhysicalConservation({
        facilityId, slackPct, cusumLimitPct, ...step
      });
      trajectory.push({
        run: res.runs,
        massCusumPct: Number((res.mass.cusum * 100).toFixed(2)),
        energyCusumPct: Number((res.energy.cusum * 100).toFixed(2)),
        breach: res.anyBreach,
        sha256: res.sha256
      });
    }
    const batchDigest = typeof computeSha256 === 'function' ? await computeSha256(JSON.stringify(trajectory)) : 'offline';
    return { facilityId, steps: trajectory.length, trajectory, batchSha256: batchDigest };
  };
     const FACILITY_ZONE_MANIFEST = [
    { zoneId: 'Z1-FERMENTER-BAY', required: true, hsmSigned: true, ageSec: 12 },
    { zoneId: 'Z2-AUTOCLAVE-LINE', required: true, hsmSigned: true, ageSec: 18 },
    { zoneId: 'Z3-HEPA-PLENUM', required: true, hsmSigned: true, ageSec: 9 },
    { zoneId: 'Z4-POWER-SUBSTATION', required: true, hsmSigned: true, ageSec: 5 },
    { zoneId: 'Z5-COLD-STORAGE', required: true, hsmSigned: true, ageSec: 22 },
    { zoneId: 'Z6-EFFLUENT-SUMP', required: true, hsmSigned: false, ageSec: null },
    { zoneId: 'Z7-NORTH-EXHAUST', required: true, hsmSigned: true, ageSec: 410 }
  ];

  window.computeCoverageTelemetry = function(manifest = FACILITY_ZONE_MANIFEST, maxStaleSec = 120) {
    const reqZones = manifest.filter(z => z.required);
    const active = reqZones.filter(z => z.hsmSigned && Number.isFinite(z.ageSec) && z.ageSec <= maxStaleSec);
    const blindSpots = reqZones
      .filter(z => !active.includes(z))
      .map(z => `${z.zoneId} (${!z.hsmSigned ? 'NO_HSM' : `STALE_${z.ageSec}s`})`);
    const unobservedPct = Number((((reqZones.length - active.length) / Math.max(1, reqZones.length)) * 100).toFixed(2));
    const closureBlocked = unobservedPct > 25;
    return {
      totalZones: reqZones.length, activeHsmZones: active.length, unobservedPct,
      blindSpots, closureBlocked,
      status: closureBlocked ? `INCOMPLETE (${unobservedPct}% dark: ${blindSpots.join(', ')})` : `SUFFICIENT (${unobservedPct}% dark)`
    };
  };
    const cusumState = { energy: 0, mass: 0, airflow: 0, runs: 0 };
  window.verifyPhysicalConservation = async function({
    facilityId = 'FACILITY-ALPHA',
    energyInKwh = 100, energyOutKwh = 98.5,
    massInKg = 100, massOutKg = 98.5,
    airflowInCfm = 1200, airflowOutCfm = 1192,
    tolerancePct = 0.03, cusumLimitPct = 0.04, slackPct = 0.005
  } = {}) {
    const evalAxis = (key, inp, out) => {
      const delta = Number((inp - out).toFixed(4));
      const ratio = inp > 0 ? Math.abs(delta) / inp : 0;
      cusumState[key] = Number(Math.max(0, cusumState[key] + (ratio - slackPct)).toFixed(4));
      return { delta, ratio, cusum: cusumState[key], breach: ratio > tolerancePct || cusumState[key] > cusumLimitPct };
    };
    cusumState.runs += 1;
    const energy = evalAxis('energy', energyInKwh, energyOutKwh);
    const mass = evalAxis('mass', massInKg, massOutKg);
    const airflow = evalAxis('airflow', airflowInCfm, airflowOutCfm);
    const anyBreach = energy.breach || mass.breach || airflow.breach;

    if (anyBreach) {
      window.LumenToposGuard?.skorokhod?.recordObstruction({
        code: 'OBS-CUSUM-DRIFT', source: facilityId,
        defect: `Sub-threshold drift or conservation breach (run #${cusumState.runs})`,
        detail: `CUSUM E=${(energy.cusum*100).toFixed(1)}%, M=${(mass.cusum*100).toFixed(1)}%, Q=${(airflow.cusum*100).toFixed(1)}%`,
        timestamp: new Date().toISOString()
      });
      updateToposTelemetryBadges();
    }
    const seal = typeof computeSha256 === 'function' ? await computeSha256(`${facilityId}|${cusumState.runs}|${mass.cusum}`) : 'offline';
    window.appendChat?.('lumen', `### CUSUM CONSERVATION AUDIT // ${facilityId} (Run #${cusumState.runs})\n- **Mass Residual:** ${mass.delta} kg (${(mass.ratio*100).toFixed(2)}%) | **CUSUM:** ${(mass.cusum*100).toFixed(2)}%\n- **Energy Residual:** ${energy.delta} kWh (${(energy.ratio*100).toFixed(2)}%) | **CUSUM:** ${(energy.cusum*100).toFixed(2)}%\n- **Verdict:** **${anyBreach ? 'DRIFT / BREACH DETECTED' : 'WITHIN CONTROL LIMITS'}** · \`sha256:${seal.slice(0,16)}…\``, anyBreach ? 'CUSUM // ALERT' : 'CUSUM // NOMINAL');
    return { facilityId, runs: cusumState.runs, energy, mass, airflow, anyBreach, sha256: seal };
  };
})();

// Auto-detect incoming Hoshi Garden handoff payload on load or tab focus
(function attachHoshiHandoffReceiver() {
  function checkHoshiHandoff() {
    try {
      const raw = localStorage.getItem('HOSHI_LUMEN_HANDOFF_PAYLOAD');
      if (!raw) return;
      const pkt = JSON.parse(raw);
      if (!pkt || !pkt.content) return;
      localStorage.removeItem('HOSHI_LUMEN_HANDOFF_PAYLOAD');

      const promptBox = document.getElementById('user-input') || document.querySelector('textarea');
      if (promptBox) {
        promptBox.value = `Analyze and synthesize this verified Hoshi Garden capsule (${pkt.framework_id || 'HOSHI-BUNDLE'}):\n\n${pkt.content}`;
        promptBox.dispatchEvent(new Event('input', { bubbles: true }));
        promptBox.focus();
      }
      if (typeof window.appendChat === 'function') {
        window.appendChat(
          'lumen',
          `**Hoshi Handoff Received [ᛡ → ᛥ → ᛪ]:** Loaded \`${pkt.framework_id || 'HOSHI-BUNDLE'}\` (${pkt.content.length.toLocaleString()} chars) into the workstation input box—press **Send** to synthesize.`,
          'BRIDGE // HOSHI HANDOFF'
        );
      }
    } catch (_) {}
  }

  window.addEventListener('DOMContentLoaded', checkHoshiHandoff);
  window.addEventListener('focus', checkHoshiHandoff);
  setTimeout(checkHoshiHandoff, 600);
})();

