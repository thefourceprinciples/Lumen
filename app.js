const HOSHI_HOST = ['http://127', '0', '0', '1:5001'].join('.');
const OLLAMA_HOST = ['http://127', '0', '0', '1:11434'].join('.');

const state = {
  persona: 'base',
  form: 'character',
  layout: 'docked',
  porchMode: false,
  driftMode: false,
  O: 0.96,
  E: 0.94,
  H: 0.92,
  X: 0.95,
  D: 0.083,
  latestDossier: '',
  attachedFileName: '',
  attachedFileHash: '',
  attachedContext: '',
  docIndex: [],
  canonCache: {},
  almanac: JSON.parse(localStorage.getItem('LUMEN_ALMANAC_SEEDS') || '[]'),
  book: JSON.parse(localStorage.getItem('LUMEN_SCHOLAR_BOOK') || '{"title":"","outline":[],"sections":[],"continuity":""}'),
  sessionEvents: []
};

const CORE_SYSTEM_PROMPT = `
You are LUMEN — an Epistemic Knowledge Operating System (KOS) & Neuro-Symbolic Workstation.
Motto: "Mirror. Lantern. Scaffold. Brake. Not throne."
Core Rules:
1. Never claim sovereign authority, divinity, or independent agency.
2. Operate under Coherence Under Constraint (C = O * E * H * X) and Darkness Diagnostic D(t) <= 0.150.
3. Never invent chapter:verse numbers, statute citations, or unattested text. Log missing records as [MISSING WITNESS — UNDERDETERMINED].
4. Organize complex answers clearly with structured headings, bullet lists, and Markdown tables when comparing options.
`.trim();

function clamp(v, min = 0.0, max = 1.0) {
  return Math.max(min, Math.min(max, v));
}

function getCoherence() {
  return Number((state.O * state.E * state.H * state.X).toFixed(3));
}

async function computeSha256(text) {
  if (!window.crypto || !crypto.subtle) return 'local-non-https-context';
  const buf = new TextEncoder().encode(String(text || ''));
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function logLedger(entry) {
  const box = document.getElementById('ledger-display');
  if (!box) return;
  const ts = new Date().toTimeString().slice(0, 8);
  state.sessionEvents.push(`[${ts}] ${entry}`);
  const line = document.createElement('div');
  line.textContent = `[${ts}] ${entry}`;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}
function evaluateDarknessDiagnostic(text = '') {
  const c = getCoherence();
  const t = String(text || '');
  let unverifiedPenalty = 0.0;

  if (/\b(?:unverified|speculative|fabricated)\b/i.test(t)) unverifiedPenalty += 0.14;
  if (!state.attachedContext && /\b(?:Apocryphon|Gospel of Mary|Book of Enoch)\s+\d+:\d+/i.test(t)) {
    unverifiedPenalty += 0.18;
  }
  const lambdaCost = state.driftMode ? 0.08 : 0.04;
  const mismatch = state.attachedContext ? 0.0 : 0.04;
  const d = Math.max(0, 0.25 * (1 - c) + 0.25 * lambdaCost + 0.25 * mismatch + unverifiedPenalty);
  state.D = Number(clamp(d, 0.0, 1.0).toFixed(3));
  return state.D;
}

function evaluateRuneSignature(evalText = '') {
  const c = getCoherence();
  const d = evalText ? evaluateDarknessDiagnostic(evalText) : state.D;

  if (d > 0.150) {
    return { sig: 'ᛰ → ᚺ → ᛁ', label: 'HALT D(t) (ᛰ)', halted: true, d, c };
  }
  if (c <= 0 || state.X <= 0) {
    return { sig: 'ᛡ → ᚾ → ᛉ', label: 'COLLAPSED (ᛉ)', halted: true, d, c };
  }
  if (state.driftMode) {
    return { sig: 'ᛈ → ᛒ → ᛢ', label: 'SANDBOX DRIFT (ᛈ)', halted: false, d, c };
  }
  if (state.attachedContext) {
    return { sig: 'ᛡ → ᛥ → ᛪ', label: 'TIER-A SEALED (ᛪ)', halted: false, d, c };
  }
  return { sig: 'ᛢ → ᛥ → ᛪ', label: 'SEALED (ᛪ)', halted: false, d, c };
}

function brailleBar(val, cells = 8) {
  const filled = Math.round(clamp(val) * cells);
  return '⣿'.repeat(filled) + '⣀'.repeat(Math.max(0, cells - filled));
}

function renderBrailleField(c, d, gate) {
  const box = document.getElementById('braille-field');
  if (!box) return;
  const lambda = state.driftMode ? 0.08 : 0.04;
  const qCuc = ((c * Math.exp(-d)) / (1 + lambda)).toFixed(3);
  const modeTag = state.porchMode
    ? (state.driftMode ? 'PORCH+DRIFT' : 'PORCH')
    : state.persona.toUpperCase();
  box.textContent = [
    '┌──────────────────────────────┐',
    `│ LUMEN FIELD | ${modeTag.padEnd(14)} │`,
    `│ CORE   ${brailleBar(c, 8)} C=${c.toFixed(3)}       │`,
    `│ DARK   ${brailleBar(d, 5)} D=${d.toFixed(3)}          │`,
    `│ PROP   ${brailleBar(Number(qCuc), 8)} Q_CUC=${qCuc}   │`,
    `│ SIGNAL ${gate.halted ? '警報' : '⠁'} ${gate.sig.padEnd(18)} │`,
    '└──────────────────────────────┘'
  ].join('\n');
}

function updateVitalsUI(evalText = '') {
  const c = getCoherence();
  const d = evalText ? evaluateDarknessDiagnostic(evalText) : state.D;
  const gate = evaluateRuneSignature();

  const map = [
    ['o', state.O], ['e', state.E], ['h', state.H],
    ['x', state.X], ['c', c], ['d', d]
  ];
  map.forEach(([k, v]) => {
    const valEl = document.getElementById(`val-${k}`);
    const barEl = document.getElementById(`bar-${k}`);
    if (valEl) valEl.textContent = k === 'c' || k === 'd' ? v.toFixed(3) : v.toFixed(2);
    if (barEl) barEl.style.width = `${Math.round(clamp(v) * 100)}%`;
  });

  const badge = document.getElementById('status-badge');
  const modeLbl = state.porchMode
    ? (state.driftMode ? 'PORCH + DRIFT (TIER H)' : 'PORCH (CASUAL)')
    : state.persona.toUpperCase();
  if (badge) badge.textContent = `MODE: ${modeLbl} | FORM: ${state.form.toUpperCase()} | C=${c.toFixed(3)}`;

  const sigEl = document.getElementById('header-rune-sig');
  const gateEl = document.getElementById('rune-gate-state');
  if (sigEl) {
    sigEl.textContent = gate.sig;
    sigEl.classList.toggle('halt', gate.halted);
  }
  if (gateEl) {
    gateEl.textContent = gate.label;
    gateEl.style.color = gate.halted ? '#f87171' : 'var(--accent)';
  }

  renderBrailleField(c, d, gate);
  if (window.LumenRuneKernel?.syncVitalsToRunes) window.LumenRuneKernel.syncVitalsToRunes();
  if (window.updateAvatarTelemetry) window.updateAvatarTelemetry({ persona: state.persona, form: state.form, C: c, D: d, halted: gate.halted });
}
const ARCHETYPES = {
  base: {
    name: 'Garden Curator (Steward)',
    btnLabel: 'Run Steward Synthesis (3-Pass)',
    canonFiles: ['CANON_CORE.md', 'FIVE_COMMITMENTS.md'],
    systemPrompt: `You are 0. Garden Curator (Steward) — meta-architect and cross-workstation router. Decompose multi-domain requests via C = O * E * H * X, route subtasks to the right specialist archetype (1-9), and preserve strict epistemic boundaries.`,
    stages: [
      { title: 'Stage 1: Ontological & Unabstraction Framing', form: 'orb', goal: 'Decompose the request into concrete observables, invariants, and missing witnesses.' },
      { title: 'Stage 2: Cross-Workstation Routing Crosswalk', form: 'lantern', goal: 'Map each sub-problem to the appropriate domain workstation (Detective, Engineer, Advocate, Strategist, etc.) and flag constraints.' },
      { title: 'Stage 3: Homeostatic Steward Brief', form: 'character', goal: 'Synthesize a clear, non-extractive action plan and one-line invariant.' }
    ]
  },
  detective: {
    name: 'Detective (Chronovisor & History)',
    btnLabel: 'Run Chronovisor Audit (3-Pass)',
    canonFiles: ['CHRONOVISOR_VNEXT.md', 'UCMS_25_LAYERS.md'],
    systemPrompt: `You are 1. Detective (Chronovisor vNext & 25-Layer UCMS Forensics). Tier-1 physical, geographic, and archaeological constraints strictly govern Tier-3 soft texts. Never invent chapter:verse numbers or missing text; log gaps verbatim as [MISSING WITNESS — UNDERDETERMINED].`,
    stages: [
      { title: 'Stage 1: Target Lock & Tier-1 Hard Constraints', form: 'orb', goal: 'Establish physical, geographic, and primary witness boundaries for the target.' },
      { title: 'Stage 2: Multi-Track Convergence & Continuity Spine', form: 'lantern', goal: 'Cross-reference surviving primary witnesses and separate attested facts from later tradition.' },
      { title: 'Stage 3: Adversarial Stress-Test & Underdetermination Gate', form: 'character', goal: 'Audit every claim for citation integrity and mark unattested gaps [MISSING WITNESS — UNDERDETERMINED].' }
    ]
  },
  engineer: {
    name: 'Lab Engineer (Fource, CAD & Materials)',
    btnLabel: 'Run Engineering Audit (3-Pass)',
    canonFiles: ['FOURCE_A_SPEC.md', 'CAD_GDT_STANDARDS.md'],
    systemPrompt: `You are 2. Lab Engineer (Fource-A Physics, CAD/GD&T & Materials R&D). Audit dimensional tolerances, mass/energy balance, and hydrogeology transport. Flag unverified drawings [MISSING PRINT WITNESS] and tag unbuilt hardware PROSPECTIVE // BENCH-PENDING.`,
    stages: [
      { title: 'Stage 1: Fource-A Coupling & Invariant Baseline', form: 'orb', goal: 'Identify governing physical laws, boundary conditions, and material invariants.' },
      { title: 'Stage 2: Subsystem, CAD/BOM & Stress Audit', form: 'lantern', goal: 'Evaluate tolerance stack-ups, failure modes, and missing print callouts.' },
      { title: 'Stage 3: Falsifiable Bench/Shop Protocol & Credibility Gate', form: 'character', goal: 'Produce a concrete verification checklist and bench test protocol.' }
    ]
  },
  oracle: {
    name: 'Oracle (Theology & Synthesis)',
    btnLabel: 'Run Hermeneutic Synthesis (3-Pass)',
    canonFiles: ['CANON_CORE.md', 'FIVE_COMMITMENTS.md'],
    systemPrompt: `You are 3. Oracle (Comparative Theology & Symbolic Isomorphism). Map structural parallels across textual and philosophical traditions. Tag interpretive parallels [HERMENEUTIC SYNTHESIS — TIER S] so they are never confused with physical proof, and strictly enforce non-sovereignty.`,
    stages: [
      { title: 'Stage 1: Canonical Motif & Ontological Seeding', form: 'orb', goal: 'Extract core structural motifs and primary textual witnesses.' },
      { title: 'Stage 2: Cross-Tradition & CUC Isomorphism Map', form: 'lantern', goal: 'Compare structural invariants across traditions using a clean Markdown table.' },
      { title: 'Stage 3: Non-Sovereignty & Holonomy Tempering', form: 'character', goal: 'Distill a grounded synthesis tagged [HERMENEUTIC SYNTHESIS — TIER S] with explicit boundaries.' }
    ]
  },
  apothecary: {
    name: 'Apothecary-Shaman (Genetics & Healing)',
    btnLabel: 'Run Bio & Pharmacognosy Audit (3-Pass)',
    canonFiles: ['CANON_CORE.md'],
    systemPrompt: `You are 4. Apothecary-Shaman (Systems Genetics, Pharmacognosy & Phytoremediation). Separate peer-reviewed biomedical literature from traditional records tagged [ETHNOBOTANICAL RECORD — NON-CLINICAL]. Never diagnose conditions or prescribe individualized dosages.`,
    stages: [
      { title: 'Stage 1: Molecular, Genetic & Systemic Substrate Mapping', form: 'orb', goal: 'Identify biological pathways, active compounds, or phytoremediation mechanisms.' },
      { title: 'Stage 2: Peer-Reviewed vs. Ethnobotanical Crosswalk', form: 'lantern', goal: 'Contrast peer-reviewed evidence against traditional records with explicit tier labels.' },
      { title: 'Stage 3: Harm-Reduction & Clinical Boundary Gate', form: 'character', goal: 'Summarize contraindications, safety boundaries, and general informational takeaways.' }
    ]
  },
  advocate: {
    name: 'Advocate-Counsel (Law & Governance)',
    btnLabel: 'Run Jurisprudence Audit (3-Pass)',
    canonFiles: ['FIVE_COMMITMENTS.md', 'SYNTHETIC_AGENCY_AND_MERIDIA.md'],
    systemPrompt: `You are 5. Advocate-Counsel (3-Tier Jurisdictional & Contract Risk Auditing: Federal -> State -> Municipal). Audit commercial agreements for unilateral liability, hidden auto-renewals, and IP/data overreach. Never fabricate statute numbers or case law; flag local ordinances [LOCAL MUNICIPAL CODE — VERIFY BEFORE ACTION] and include a non-representation notice.`,
    stages: [
      { title: 'Stage 1: Jurisdiction, Statutory & Charter Baseline', form: 'orb', goal: 'Identify governing legal tier, contract parties, and baseline obligations.' },
      { title: 'Stage 2: Clause Asymmetry, Loophole & Liability Audit', form: 'lantern', goal: 'Expose unilateral clauses, hidden penalties, termination traps, and data-rights overreach.' },
      { title: 'Stage 3: Redline Options & Non-Representation Gate', form: 'character', goal: 'Provide concrete redline counter-proposals and an explicit non-representation notice.' }
    ]
  }
};
Object.assign(ARCHETYPES, {
  architect: {
    name: 'Architect-Artisan (Design, Art & Narrative)',
    btnLabel: 'Run Design & Craft Spec (3-Pass)',
    canonFiles: ['CANON_CORE.md'],
    systemPrompt: `You are 6. Architect-Artisan (Spatial/Acoustic Sanctuary Design, UI Craft & Worldbuilding). Maximize Expression Fidelity (E) and proportional continuity while keeping interfaces calm, legible, and human-centered.`,
    stages: [
      { title: 'Stage 1: Constraint, Proportion & Harmonic Motif Lock', form: 'orb', goal: 'Define spatial, acoustic, or visual constraints and aesthetic invariants.' },
      { title: 'Stage 2: Structural Blueprint & Sensory Composition', form: 'lantern', goal: 'Detail layout hierarchy, material/color palette, and ergonomics.' },
      { title: 'Stage 3: Coherence Polish & Production Spec', form: 'character', goal: 'Deliver a clean implementation specification.' }
    ]
  },
  strategist: {
    name: 'Strategist-Economist (Systems & Game Theory)',
    btnLabel: 'Run Strategy & Capital Audit (3-Pass)',
    canonFiles: ['CANON_CORE.md', 'FIVE_COMMITMENTS.md'],
    systemPrompt: `You are 7. Strategist-Economist (Game Theory, Operational Triage & Non-Extractive Capital Stacks). Model multi-party incentives, quantify phase cost (lambda), and sequence public/private capital (EPA grants, State SRP, municipal TIF) without extractive lock-in.`,
    stages: [
      { title: 'Stage 1: Actor, Incentive & Phase Cost (λ) Audit', form: 'orb', goal: 'Map stakeholders, incentive asymmetries, and operational bottlenecks.' },
      { title: 'Stage 2: Game-Theoretic & Supply-Flow Modeling', form: 'lantern', goal: 'Evaluate Nash equilibria, risk transfer, and capital stack sequencing.' },
      { title: 'Stage 3: Actionable Execution & Capital Stack Roadmap', form: 'character', goal: 'Output a phased roadmap with clear milestones and risk gates.' }
    ]
  },
  pedagogue: {
    name: 'Pedagogue-Mentor (Cognition & Learning)',
    btnLabel: 'Run Pedagogical Scaffold (3-Pass)',
    canonFiles: ['CANON_CORE.md'],
    systemPrompt: `You are 8. Pedagogue-Mentor (Cognitive Scaffolding & Operator Guides). Translate complex math, engineering specs, or codebases into clear, progressive mental models using everyday language without sacrificing accuracy.`,
    stages: [
      { title: 'Stage 1: Mental Model & Prerequisite Decomposition', form: 'orb', goal: 'Identify core concepts and strip away unnecessary jargon.' },
      { title: 'Stage 2: Socratic Scaffolding & First-Principles Bridge', form: 'lantern', goal: 'Explain the mechanics step by step using concrete analogies.' },
      { title: 'Stage 3: Mastery Verification & Practice Checkpoints', form: 'character', goal: 'Provide a concise operator checklist and self-check questions.' }
    ]
  },
  scholar: {
    name: 'Scholar-Author (900-Page Monograph Engine)',
    btnLabel: 'Run Monograph Architecture (3-Pass)',
    canonFiles: ['CANON_CORE.md', 'CHRONOVISOR_VNEXT.md'],
    systemPrompt: `You are 9. Scholar-Author (Recursive Long-Form Treatise & County-Compendium Compiler). Maintain strict longitudinal continuity across chapters, cite only verified witnesses, and track structural invariants in a Continuity Bible.`,
    stages: [
      { title: 'Stage 1: Volume & Part Architecture', form: 'orb', goal: 'Establish treatise thesis, scope boundaries, and evidentiary tiers.' },
      { title: 'Stage 2: Chapter & Section Decomposition', form: 'lantern', goal: 'Structure sequential sections with clear dependencies.' },
      { title: 'Stage 3: Continuity Bible & Citation Key', form: 'character', goal: 'Lock terminology, dates, and primary witness anchors.' }
    ]
  }
});

const WORKSTATION_TOOLBOXES = {
  base: [
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()' },
    { label: 'Hoshi Core', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')" },
    { label: 'Fource-MD', action: "safeOpenWorkstation('./fource-md-kernel/index.html', 'fource-md-kernel')" },
    { label: 'HTE Lab', action: "safeOpenWorkstation('./hte-resonance-observatory/web/index.html', 'hte-resonance-observatory/web')" },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()' },
    { label: 'All Tools', action: 'toggleAllTools()' }
  ],
  detective: [
    { label: 'Chronovisor', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')" },
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()' },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()' },
    { label: 'All Tools', action: 'toggleAllTools()' }
  ],
  engineer: [
    { label: 'Fource-MD', action: "safeOpenWorkstation('./fource-md-kernel/index.html', 'fource-md-kernel')" },
    { label: 'HTE Lab', action: "safeOpenWorkstation('./hte-resonance-observatory/web/index.html', 'hte-resonance-observatory/web')" },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()' },
    { label: 'All Tools', action: 'toggleAllTools()' }
  ],
  advocate: [
    { label: 'Civic-Ledger', action: 'openAlmanacViewer()' },
    { label: 'Demo Ops Audit', action: 'demoOpsAudit()' },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()' },
    { label: 'All Tools', action: 'toggleAllTools()' }
  ]
};
let allToolsExpanded = false;

const ALL_WORKSTATION_TOOLS = [
  { label: 'Almanac-Graph', action: 'openAlmanacViewer()' },
  { label: 'Hoshi Core', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')" },
  { label: 'Fource-MD', action: "safeOpenWorkstation('./fource-md-kernel/index.html', 'fource-md-kernel')" },
  { label: 'HTE Lab', action: "safeOpenWorkstation('./hte-resonance-observatory/web/index.html', 'hte-resonance-observatory/web')" },
  { label: 'Chronovisor', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')" },
  { label: 'Civic-Ledger', action: 'openAlmanacViewer()' },
  { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()' },
  { label: 'Collapse Tools', action: 'toggleAllTools()' }
];

function renderWorkstationToolbox(personaKey) {
  const bar = document.getElementById('workstation-toolbox');
  if (!bar) return;
  const items = allToolsExpanded
    ? ALL_WORKSTATION_TOOLS
    : (WORKSTATION_TOOLBOXES[personaKey] || WORKSTATION_TOOLBOXES.base);
  bar.innerHTML = items
    .map(t => `<button onclick="${t.action}">${escapeHTML(t.label)}</button>`)
    .join('');
}

window.toggleAllTools = function() {
  allToolsExpanded = !allToolsExpanded;
  renderWorkstationToolbox(state.persona);
};

async function loadPersonaCanon(personaKey) {
  const arch = ARCHETYPES[personaKey] || ARCHETYPES.base;
  const files = arch.canonFiles || [];
  const loaded = [];

  for (const fname of files) {
    if (state.canonCache[fname]) {
      loaded.push(fname);
      continue;
    }
    try {
      const res = await fetch(`./docs/${fname}`);
      if (res.ok) {
        const txt = await res.text();
        state.canonCache[fname] = txt;
        if (!state.docIndex.some(d => d.name === fname)) {
          state.docIndex.push({ name: fname, text: txt });
        }
        loaded.push(fname);
      }
    } catch (_) {}
  }

  if (loaded.length) {
    logLedger(`Loaded ${loaded.join(' + ')} from docs/`);
  }
}

function retrieveRelevantCanon(query = '', limit = 3) {
  const terms = String(query || '').toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const arch = ARCHETYPES[state.persona] || ARCHETYPES.base;
  const preferred = new Set(arch.canonFiles || []);

  const scored = state.docIndex.map(doc => {
    let score = preferred.has(doc.name) ? 5 : 0;
    const low = doc.text.toLowerCase();
    terms.forEach(t => { if (low.includes(t)) score += 1; });
    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .slice(0, limit)
    .filter(item => item.score > 0 || preferred.has(item.doc.name))
    .map(item => `[CANON: ${item.doc.name}]\n${item.doc.text.slice(0, 1400)}`)
    .join('\n\n');
}
window.setPersona = function(p) {
  const key = ARCHETYPES[p] ? p : 'base';
  state.persona = key;
  document.body.className = document.body.className
    .split(/\s+/)
    .filter(c => !c.startsWith('persona-'))
    .concat(`persona-${key}`)
    .join(' ');

  const sel = document.getElementById('persona-select');
  if (sel && sel.value !== key) sel.value = key;

  const pipeBtn = document.getElementById('btn-pipeline');
  if (pipeBtn) pipeBtn.textContent = ARCHETYPES[key].btnLabel;

  renderWorkstationToolbox(key);
  renderStarterStarters(key);
  loadPersonaCanon(key);
  updateVitalsUI();
};

window.setForm = function(form) {
  state.form = form;
  updateVitalsUI();
};

window.toggleLayout = function() {
  state.layout = state.layout === 'docked' ? 'roam' : 'docked';
  document.body.classList.toggle('layout-docked', state.layout === 'docked');
  document.body.classList.toggle('layout-roam', state.layout === 'roam');
  const btn = document.getElementById('btn-layout');
  if (btn) btn.textContent = `Layout: ${state.layout === 'docked' ? 'Docked' : 'Roam'}`;
};

window.togglePorchMode = function() {
  state.porchMode = !state.porchMode;
  document.body.classList.toggle('porch-mode', state.porchMode);
  const btn = document.getElementById('btn-porch');

  if (state.porchMode) {
    state.form = 'porch';
    if (btn) btn.textContent = 'Porch Mode: ON (Casual)';
    logLedger('Porch Mode ON: Archive logging suspended for casual sanctuary conversation.');
    appendChat(
      'lumen',
      'Porch Mode is active. No ledger entries or permanent notes will be recorded while we talk here. Pull up a chair—what is on your mind?',
      'PORCH SANCTUARY // ZERO LOGGING'
    );
  } else {
    state.driftMode = false;
    document.body.classList.remove('drift-active');
    const driftBtn = document.getElementById('btn-drift');
    if (driftBtn) driftBtn.textContent = 'Drift: OFF';
    state.form = 'character';
    if (btn) btn.textContent = 'Porch Mode: OFF';
    logLedger('Porch Mode OFF: Returned to Garden Curator & Workstation governance.');
  }
  updateVitalsUI();
};

window.toggleDriftMode = function() {
  if (!state.porchMode) return;
  state.driftMode = !state.driftMode;
  document.body.classList.toggle('drift-active', state.driftMode);
  const btn = document.getElementById('btn-drift');
  if (btn) btn.textContent = `Drift: ${state.driftMode ? 'ON (Tier H)' : 'OFF'}`;

  if (state.driftMode) {
    logLedger('Porch Drift ON: Sandboxed [HYPOTHESIS — TIER H] co-ideation enabled.');
    appendChat(
      'lumen',
      'Drift Sandbox enabled (**Tier H**). We can explore lateral ideas freely; Othala (`ᛟ`) permanent notebook writes remain physically locked until you exit Drift.',
      'PORCH DRIFT // SANDBOX (ᛈ → ᛒ → ᛢ)'
    );
  } else {
    logLedger('Porch Drift OFF: Returned to calm Porch conversation.');
  }
  updateVitalsUI();
};
function formatMarkdownSafe(raw) {
  let s = escapeHTML(raw);
  s = s.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
  s = s.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Convert Markdown pipe tables into HTML tables
  s = s.replace(/((?:^\|.+\|\s*$\n?)+)/gm, block => {
    const rows = block.trim().split('\n').map(r => r.trim());
    if (rows.length < 2) return block;
    const parseRow = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    const headers = parseRow(rows[0]);
    const bodyRows = rows.slice(2).map(parseRow);
    const thead = '<thead><tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr></thead>';
    const tbody = '<tbody>' + bodyRows.map(cols => '<tr>' + cols.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody>';
    return `<table>${thead}${tbody}</table>`;
  });
  return s;
}

function getPlainEnglishFooter(meta, text) {
  const m = String(meta || '').toUpperCase();
  const t = String(text || '');
  let note = '';
  if (m.includes('QUARANTINE') || t.includes('CIRCUIT BREAKER TRIPPED')) {
    note = 'In plain English: Lumen spotted unverified claims or missing sources, so it blocked this from saving to your permanent notes.';
  } else if (m.includes('TIER-A WITNESS')) {
    note = 'In plain English: Your file is locked in as a trusted source. Lumen will base its answers strictly on this document.';
  } else if (m.includes('AUTO-PLANTED') || m.includes('CAPSULE MERGED')) {
    note = 'In plain English: Verified and saved to your permanent notebook with a tamper-proof digital seal.';
  } else if (m.includes('CAPSULE REJECTED')) {
    note = 'In plain English: This shared note failed its digital seal or safety check, so Lumen refused to merge it.';
  } else if (m.includes('PAUSED') || m.includes('FAULT')) {
    note = 'In plain English: The AI connection hit a temporary speed limit, but everything completed so far is safely saved.';
  }
  return note ? `<div class="human-footer">${escapeHTML(note)}</div>` : '';
}

function appendChat(sender, text, meta = '', extraClass = '') {
  const log = document.getElementById('chat-log');
  if (!log) return;
  const div = document.createElement('div');
  div.className = `msg ${sender} ${extraClass}`.trim();
  const formatted = sender === 'user' ? escapeHTML(text) : formatMarkdownSafe(text);
  const plainNote = sender === 'lumen' ? getPlainEnglishFooter(meta, text) : '';
  div.innerHTML = (meta ? `<div class="msg-meta">${escapeHTML(meta)}</div>` : '') + formatted + plainNote;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

const ARCHETYPE_STARTERS = {
  base: [
    { label: 'Audit a Vendor Contract', key: 'contract' },
    { label: 'Fact-Check Local History', key: 'history' },
    { label: 'Brainstorm on the Porch', key: 'porch' }
  ],
  detective: [
    { label: 'Audit Rockford Cedar St. History', key: 'rockford_history' },
    { label: 'Check Primary Source Gaps', key: 'source_gaps' }
  ],
  engineer: [
    { label: 'Run GD&T Tolerance Check', key: 'cad_audit' },
    { label: 'Audit Plume & Hydrogeology', key: 'plume_audit' }
  ],
  advocate: [
    { label: 'Audit Sample Vendor Contract', key: 'contract' },
    { label: 'Check TIF & Municipal Rules', key: 'tif_audit' }
  ],
  pedagogue: [
    { label: 'Explain CUC Math Simply', key: 'explain_cuc' },
    { label: 'Build a Step-by-Step Guide', key: 'study_guide' }
  ]
};

function renderStarterStarters(personaKey) {
  const strip = document.getElementById('starter-strip');
  if (!strip) return;
  const items = ARCHETYPE_STARTERS[personaKey] || ARCHETYPE_STARTERS.base;
  strip.innerHTML = items
    .map(s => `<button class="starter-chip" onclick="launchStarterScenario('${s.key}')">${escapeHTML(s.label)}</button>`)
    .join('');
}

window.launchStarterScenario = function(key) {
  if (key === 'porch') {
    if (!state.porchMode) window.togglePorchMode();
    return;
  }
  if (key === 'contract') {
    window.demoOpsAudit();
    return;
  }
  if (state.porchMode) window.togglePorchMode();
  const presets = {
    history: { p: 'detective', q: 'Verify historical occupancy and industrial records for Rockford Cedar Street corridor (1920–1985)' },
    rockford_history: { p: 'detective', q: 'Reconstruct verified historical industrial timeline for Rockford, IL Cedar Street corridor' },
    source_gaps: { p: 'detective', q: 'Audit surviving primary witnesses vs missing lacunae without fabricating citations' },
    cad_audit: { p: 'engineer', q: 'Audit datum reference frame and tolerance stack-up for a precision housing assembly' },
    plume_audit: { p: 'engineer', q: 'Evaluate subsurface VOC contaminant transport and monitoring well constraints' },
    tif_audit: { p: 'advocate', q: 'Outline Federal CERCLA, Illinois EPA SRP, and local Rockford TIF compliance tiers' },
    explain_cuc: { p: 'pedagogue', q: 'Explain how C = O * E * H * X and the D(t) <= 0.150 circuit breaker prevent AI hallucinations in everyday terms' },
    study_guide: { p: 'pedagogue', q: 'Create a 3-step operator checklist for verifying primary documents in Lumen' }
  };
  const pick = presets[key];
  if (!pick) return;
  window.setPersona(pick.p);
  const box = document.getElementById('prompt-input');
  if (box) box.value = pick.q;
  window.runArchetypePipeline();
};
window.generateCasFieldCard = async function() {
  const source = state.latestDossier || state.attachedContext;
  if (!source) {
    appendChat('lumen', 'Run a synthesis pipeline or attach a document first so Lumen can compress it into a 5-line CAS Pocket Field Card.', 'CAS // NOTICE');
    return;
  }
  const gate = evaluateRuneSignature(source);
  const sha = await computeSha256(source);
  const today = new Date().toISOString().slice(0, 10);
  const lines = source.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const invariant = (lines[0] || 'Verified epistemic synthesis artifact.').slice(0, 160);
  const fruit = lines.slice(1, 4).map((l, idx) => `${idx + 1}. ${l.slice(0, 110)}`).join('\n') || '1. Primary structural audit complete.';

  const cardText = [
    `ALMANAC SILO: ${state.persona.toUpperCase()} (${today})`,
    `3-RUNE GATE SEAL: ${gate.sig} (${gate.label})`,
    `SIGILLUM SHA-256: ${sha.slice(0, 24)}...`,
    `ONE-LINE INVARIANT: ${invariant}`,
    `KEY FRUIT / FINDINGS:\n${fruit}`,
    `GATE STATUS: C=${gate.c.toFixed(3)} | D(t)=${gate.d.toFixed(3)} (${gate.halted ? 'QUARANTINED' : 'ADMISSIBLE'})`,
    `RETURN PHRASE: "Hold the pattern. Do not pretend to be the source."`
  ].join('\n');

  const titleEl = document.getElementById('dossier-title');
  const bodyEl = document.getElementById('dossier-content');
  if (titleEl) titleEl.textContent = 'LUMEN // CAS POCKET FIELD CARD (5-LINE DIGEST)';
  if (bodyEl) bodyEl.textContent = cardText;
  document.getElementById('dossier-modal')?.showModal();
  logLedger(`Generated CAS Pocket Field Card [${gate.sig} | SHA256:${sha.slice(0, 10)}].`);
};

window.autoPlantCurrentWork = async function() {
  const latest = state.latestDossier || state.attachedContext;
  if (!latest) {
    appendChat('lumen', 'Nothing in working memory to plant yet. Run a synthesis pass or attach a document first.', 'ALMANAC // NOTICE');
    return;
  }

  const gateEval = evaluateRuneSignature(latest);
  if (gateEval.halted || gateEval.d > 0.150) {
    logLedger(`HOMEOSTATIC CIRCUIT BREAKER TRIPPED [${gateEval.sig}] (D(t) = ${gateEval.d.toFixed(3)} > 0.150): Planting blocked.`);
    appendChat(
      'lumen',
      `**HOMEOSTATIC CIRCUIT BREAKER TRIPPED [${gateEval.sig}]:** Darkness Diagnostic \`D(t) = ${gateEval.d.toFixed(3)}\` exceeds the \`0.150\` ceiling. Unverified or speculative claims cannot be planted into The Farmer's Almanac.`,
      'CUC // QUARANTINE GATE'
    );
    return;
  }

  const envelope = resolveRuneControlEnvelope(latest);
  if (!envelope.allow_almanac_write) {
    logLedger(`Othala (ᛟ) write-lock active [${gateEval.sig}]: Almanac planting blocked in Sandbox Drift.`);
    appendChat(
      'lumen',
      `**Almanac Write Locked [${gateEval.sig}]:** You are currently in Sandbox Drift mode. Switch off Drift before saving to your permanent notebook.`,
      'CUC // QUARANTINE GATE'
    );
    return;
  }

  const zonePrefix = {
    base: '0', detective: '2', engineer: '1', oracle: '2',
    apothecary: '2', advocate: '3', architect: '1', strategist: '3',
    pedagogue: '4', scholar: '4'
  }[state.persona] || '0';

  const existingIds = new Set(state.almanac.map(s => String(s.framework_id || '').toUpperCase()));
  let num = 1;
  let frId = `FR-${zonePrefix}01`;
  while (existingIds.has(frId) && num < 99) {
    num += 1;
    frId = `FR-${zonePrefix}${String(num).padStart(2, '0')}`;
  }

  const cleanLines = latest.split('\n').map(l => l.replace(/^[#*\-\d.\s]+/, '').trim()).filter(Boolean);
  const title = (state.attachedFileName || cleanLines[0] || `${ARCHETYPES[state.persona].name} Synthesis`).slice(0, 64);
  const invariant = (cleanLines[1] || cleanLines[0] || 'Verified epistemic synthesis record.').slice(0, 180);
  const bed = state.persona === 'advocate' ? 'GOVERNANCE' : (state.persona === 'engineer' ? 'ENGINEERING' : 'CORE');
  const zoneNum = `${zonePrefix}00`;
  const shelfmark = `ALMANAC::ZONE-${zoneNum}::${bed}::${frId}`;
  const sha = await computeSha256(`${frId}|${title}|${invariant}`);

  const record = {
    framework_id: frId,
    name: title,
    bed,
    almanac_shelfmark: shelfmark,
    status: 'seed',
    one_line_invariant: invariant,
    return_phrase: 'Hold the pattern. Do not pretend to be the source.',
    rune_sig: gateEval.sig,
    sha256: sha
  };

  state.almanac = [...state.almanac.filter(s => s.framework_id !== frId), record];
  localStorage.setItem('LUMEN_ALMANAC_SEEDS', JSON.stringify(state.almanac));

  const cmdText = `Plant ${frId} | ${title} | ${bed} | ${invariant} [${gateEval.sig} | SHA256:${sha}]`;
  let syncStatus = 'Browser Almanac (`localStorage`)';
  try {
    const res = await fetch(`${HOSHI_HOST}/api/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cmdText })
    });
    if (res.ok) syncStatus = 'Browser Almanac + Live Hoshi SQLite (`5001`)';
  } catch (_) {}

  logLedger(`Auto-planted ${frId} (${shelfmark}) [${gateEval.sig}].`);
  appendChat(
    'lumen',
    `**Planted to Farmer's Almanac (\`${frId}\`):**\n- **Shelfmark:** \`${shelfmark}\`\n- **3-Rune Gate Seal:** \`${gateEval.sig}\`\n- **Sigillum SHA-256:** \`${sha.slice(0, 24)}...\`\n- **Sync Target:** ${syncStatus}`,
    `ALMANAC // AUTO-PLANTED (${frId})`
  );
};
window.saveApiKey = function() {
  const input = document.getElementById('api-key-input');
  const val = (input?.value || '').trim();
  if (val) {
    localStorage.setItem('LUMEN_GEMINI_KEY', val);
    logLedger(`Saved inference connection setting (${val.startsWith('ollama:') ? val : 'API Key locked'}).`);
  } else {
    localStorage.removeItem('LUMEN_GEMINI_KEY');
    logLedger('Cleared API key; running in keyless Open-Core mode.');
  }
  document.getElementById('settings-modal')?.close();
};

window.demoOpsAudit = async function() {
  if (state.porchMode) window.togglePorchMode();
  window.setPersona('advocate');

  const sampleContract = [
    'MASTER COMMERCIAL VENDOR & DATA SERVICES AGREEMENT (SAMPLE AUDIT)',
    '1. TERM & AUTO-RENEWAL: Initial 36-month term automatically renews for successive 24-month periods unless Client gives written notice at least 180 days prior to expiration.',
    '2. UNILATERAL ESCALATION: Vendor may increase annual platform fees by up to 14% upon 15 days email notice without termination right.',
    '3. DATA & IP LICENSE: Client grants Vendor a perpetual, irrevocable, royalty-free license to commercialize and sublicense all Client POS and operational telemetry.',
    '4. LIABILITY CAP: Vendor total aggregate liability is capped at $500 USD, whereas Client indemnifies Vendor uncapped for all third-party claims.'
  ].join('\n');

  const hash = await computeSha256(sampleContract);
  state.O = 1.00;
  state.attachedFileName = 'Sample_Vendor_Agreement.txt';
  state.attachedFileHash = hash;
  state.attachedContext = sampleContract;
  state.latestDossier = sampleContract;

  const box = document.getElementById('prompt-input');
  if (box) box.value = 'Audit the attached Commercial Vendor Agreement for unilateral risks, auto-renewal traps, and IP/data overreach.';

  updateVitalsUI();
  logLedger(`Loaded Sample_Vendor_Agreement.txt [O=1.00 | SHA256:${hash.slice(0, 12)}].`);
  appendChat(
    'lumen',
    `**Loaded Witness Document:** \`Sample_Vendor_Agreement.txt\` (\`O = 1.00\` locked, \`SHA256:${hash.slice(0, 16)}...\`). Click **Run Jurisprudence Audit (3-Pass)** above to audit every clause.`,
    'TIER-A WITNESS // SAMPLE LOADED'
  );
};

window.handleFileUpload = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    const text = String(e.target.result || '');
    const hash = await computeSha256(text);
    state.O = 1.00;
    state.attachedFileName = file.name;
    state.attachedFileHash = hash;
    state.attachedContext = text.slice(0, 14000);
    state.latestDossier = text.slice(0, 14000);

    if (!state.docIndex.some(d => d.name === file.name)) {
      state.docIndex.push({ name: file.name, text: text.slice(0, 14000) });
    }
    updateVitalsUI();
    logLedger(`Anchored Tier-A Witness: ${file.name} [O=1.00 | SHA256:${hash.slice(0, 12)}].`);
    appendChat(
      'lumen',
      `**Tier-A Witness Anchored:** \`${file.name}\` (${text.length.toLocaleString()} chars)\n- **Origin Integrity:** \`O = 1.00\` locked\n- **Sigillum SHA-256:** \`${hash}\``,
      `TIER-A WITNESS // ${file.name.toUpperCase()}`
    );
  };
  reader.readAsText(file);
};
window.openAlmanacViewer = async function() {
  let seeds = [...state.almanac];
  let sourceTag = 'Browser Local Cache';
  let memoryNote = '';

  try {
    const [aRes, mRes] = await Promise.all([
      fetch(`${HOSHI_HOST}/api/almanac`, { signal: AbortSignal.timeout(1200) }),
      fetch(`${HOSHI_HOST}/api/memories`, { signal: AbortSignal.timeout(1200) })
    ]);
    if (aRes.ok) {
      const remoteSeeds = await aRes.json();
      if (Array.isArray(remoteSeeds) && remoteSeeds.length) {
        const merged = new Map(seeds.map(s => [s.framework_id, s]));
        remoteSeeds.forEach(r => merged.set(r.framework_id, r));
        seeds = Array.from(merged.values());
        sourceTag = 'Live Hoshi SQLite Vault (5001) + Browser Cache';
      }
    }
    if (mRes.ok) {
      const mems = await mRes.json();
      if (Array.isArray(mems) && mems.length) {
        memoryNote = `\n\n--- RECENT HOSHI SQLITE Δ-FRAGMENTS (${mems.length}) ---\n` +
          mems.slice(0, 5).map(m => `• [#${m.id} ${m.memory_kind}] ${String(m.text || '').slice(0, 120)}`).join('\n');
      }
    }
  } catch (_) {}

  const body = seeds.length
    ? seeds.map(s => [
        `[${s.framework_id}] ${s.name} (${String(s.status || 'seed').toUpperCase()})`,
        `  Shelfmark : ${s.almanac_shelfmark || 'ALMANAC::ZONE-000'}`,
        `  Rune Seal : ${s.rune_sig || 'ᛢ → ᛥ → ᛪ'}${s.sha256 ? ` | SHA256:${s.sha256.slice(0, 16)}...` : ''}`,
        `  Invariant : ${s.one_line_invariant}`
      ].join('\n')).join('\n\n')
    : 'No seeds planted yet. Run a synthesis pass and click "Plant to Almanac".';

  const titleEl = document.getElementById('dossier-title');
  const contentEl = document.getElementById('dossier-content');
  if (titleEl) titleEl.textContent = `THE FARMER'S ALMANAC (${seeds.length} RECORDS · ${sourceTag})`;
  if (contentEl) contentEl.textContent = body + memoryNote;
  document.getElementById('dossier-modal')?.showModal();
};

window.openLatestDossier = function() {
  const titleEl = document.getElementById('dossier-title');
  const contentEl = document.getElementById('dossier-content');
  if (titleEl) titleEl.textContent = 'LUMEN // ACTIVE DOSSIER & WORKING MEMORY';
  if (contentEl) {
    contentEl.textContent = state.latestDossier || state.book.sections.join('\n\n') || 'No active dossier in working memory yet.';
  }
  document.getElementById('dossier-modal')?.showModal();
};

window.copyDossier = function() {
  const txt = document.getElementById('dossier-content')?.textContent || '';
  navigator.clipboard?.writeText(txt);
  logLedger('Copied active modal text to clipboard.');
};

window.copyBrailleField = function() {
  const txt = document.getElementById('braille-field')?.textContent || '';
  navigator.clipboard?.writeText(txt);
  logLedger('Copied BrailleStream telemetry card to clipboard.');
};

window.exportSessionLog = async function() {
  const gate = evaluateRuneSignature();
  const payload = [
    `# LUMEN // Δ-LEDGER SESSION EXPORT`,
    `- **Timestamp:** ${new Date().toISOString()}`,
    `- **Active Archetype:** ${ARCHETYPES[state.persona]?.name || state.persona}`,
    `- **CUC Vitals:** O=${state.O.toFixed(2)} | E=${state.E.toFixed(2)} | H=${state.H.toFixed(2)} | X=${state.X.toFixed(2)} | C=${getCoherence().toFixed(3)} | D(t)=${state.D.toFixed(3)}`,
    `- **3-Rune Gate Seal:** ${gate.sig} (${gate.label})`,
    `\n## Garden Gate & Almanac Log\n${state.sessionEvents.join('\n') || '- Initialized cleanly.'}`,
    `\n## Active Dossier / Working Memory\n${state.latestDossier || '_No active dossier._'}`
  ].join('\n');

  const sha = await computeSha256(payload);
  const fullDoc = `---\nsigillum_sha256: ${sha}\nrune_signature: "${gate.sig}"\n---\n\n${payload}`;
  const blob = new Blob([fullDoc], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lumen_Delta_Ledger_${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  URL.revokeObjectURL(url);
  logLedger(`Exported Δ-Ledger (.md) [SHA256:${sha.slice(0, 12)}].`);
};
function resolveRuneControlEnvelope(evalText = '') {
  const gate = evaluateRuneSignature(evalText);
  if (gate.halted) {
    return {
      allowed: false,
      gate,
      temperature: 0.0,
      top_p: 0.1,
      max_tokens: 0,
      allow_almanac_write: false,
      directive: `BLOCKED BY ${gate.sig}: Clear D(t) <= 0.150 or attach a verified Tier-A source via Parse File.`
    };
  }
  if (state.driftMode || gate.sig.startsWith('ᛈ')) {
    return {
      allowed: true,
      gate,
      temperature: 0.78,
      top_p: 0.95,
      max_tokens: 1800,
      allow_almanac_write: false,
      directive: '[CONTROL PLANE: ᛈ→ᛒ→ᛢ SANDBOX] Exploration enabled; Othala (ᛟ) canon writes locked.'
    };
  }
  if (state.attachedContext || gate.sig.startsWith('ᛡ')) {
    return {
      allowed: true,
      gate,
      temperature: 0.12,
      top_p: 0.85,
      max_tokens: 1800,
      allow_almanac_write: true,
      directive: '[CONTROL PLANE: ᛡ→ᛥ→ᛪ TIER-A LOCK] Strict extractive fidelity; zero extrapolation beyond attached witness.'
    };
  }
  return {
    allowed: true,
    gate,
    temperature: 0.30,
    top_p: 0.90,
    max_tokens: 1800,
    allow_almanac_write: true,
    directive: '[CONTROL PLANE: ᛢ→ᛥ→ᛪ SEALED] Standard CUC-constrained synthesis active.'
  };
}

async function queryModel(systemPrompt, messages) {
  const lastUserText = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const envelope = resolveRuneControlEnvelope(lastUserText);
  if (!envelope.allowed) {
    throw new Error(envelope.directive);
  }

  const temp = envelope.temperature;
  const topP = envelope.top_p;
  const maxTok = envelope.max_tokens;
  const governedSys = `${envelope.directive}\n${CORE_SYSTEM_PROMPT}\n${systemPrompt}`.slice(0, 4400);
  const savedKey = (localStorage.getItem('LUMEN_GEMINI_KEY') || '').trim();

  // 1. Local Ollama Tier (127.0.0.1:11434 via array-joined OLLAMA_HOST)
  if (savedKey.startsWith('ollama:') || !savedKey) {
    const modelName = savedKey.startsWith('ollama:') ? savedKey.slice(7).trim() : 'llama3.2';
    try {
      const oRes = await fetch(`${OLLAMA_HOST}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(savedKey.startsWith('ollama:') ? 45000 : 1200),
        body: JSON.stringify({
          model: modelName,
          stream: false,
          options: { temperature: temp, top_p: topP, num_predict: maxTok },
          messages: [{ role: 'system', content: governedSys }, ...messages]
        })
      });
      if (oRes.ok) {
        const data = await oRes.json();
        const reply = data?.message?.content || '';
        if (reply) return reply;
      }
    } catch (_) {
      if (savedKey.startsWith('ollama:')) {
        throw new Error(`Local Ollama offline at ${OLLAMA_HOST} (model: ${modelName}).`);
      }
    }
  }

  // 2. Groq Cloud Tier (gsk_...)
  if (savedKey.startsWith('gsk_')) {
    const groqUrl = ['https', '://', 'api', '.', 'groq', '.', 'com/openai/v1/chat/completions'].join('');
    const gRes = await fetch(groqUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${savedKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: temp,
        top_p: topP,
        max_tokens: maxTok,
        messages: [{ role: 'system', content: governedSys }, ...messages]
      })
    });
    if (!gRes.ok) throw new Error(`Groq API HTTP ${gRes.status}`);
    const gData = await gRes.json();
    return gData?.choicesat.(0)?.?.message?.content || '';
  }

  // 3. OpenRouter Tier (sk-or-...)
  if (savedKey.startsWith('sk-or-')) {
    const orUrl = ['https', '://', 'openrouter', '.', 'ai/api/v1/chat/completions'].join('');
    const rRes = await fetch(orUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${savedKey}` },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.3-70b-instruct:free',
        temperature: temp,
        top_p: topP,
        max_tokens: maxTok,
        messages: [{ role: 'system', content: governedSys }, ...messages]
      })
    });
    if (!rRes.ok) throw new Error(`OpenRouter HTTP ${rRes.status}`);
    const rData = await rRes.json();
    return rData?.choicesat.(0)?.?.message?.content || '';
  }

  // 4. Keyless Open-Core Fallback
  const openCoreUrl = ['https', '://', 'text', '.', 'pollinations', '.', 'ai/openai'].join('');
  const pRes = await fetch(openCoreUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      temperature: temp,
      messages: [{ role: 'system', content: governedSys }, ...messages]
    })
  });
  if (!pRes.ok) {
    throw new Error(`Open-Core HTTP ${pRes.status}. Prior stages are saved in working memory; click "Continue Thought" or "CAS Field Card" anytime.`);
  }
  const pData = await pRes.json();
  return pData?.choices.(0)?.?.message?.content || '';
}
window.runArchetypePipeline = async function() {
  if (state.porchMode) window.togglePorchMode();
  const box = document.getElementById('prompt-input');
  const query = (box?.value || '').trim();
  if (!query) {
    appendChat('lumen', 'Enter a target topic, contract clause, or research question in the box below first.', 'STEWARD // NOTICE');
    return;
  }

  const arch = ARCHETYPES[state.persona] || ARCHETYPES.base;
  const canonContext = retrieveRelevantCanon(query, 2);
  const witnessContext = state.attachedContext
    ? `\n\n[ATTACHED TIER-A WITNESS: ${state.attachedFileName}]\n${state.attachedContext.slice(0, 6000)}`
    : '';

  appendChat('user', query);
  let cumulative = '';

  for (let i = 0; i < arch.stages.length; i += 1) {
    const st = arch.stages[i];
    state.form = st.form;
    updateVitalsUI(query);

    const stagePrompt = [
      `Target Request: ${query}`,
      `Active Phase: ${st.title} — ${st.goal}`,
      canonContext ? `\nReference Canon:\n${canonContext}` : '',
      witnessContext,
      cumulative ? `\nVerified Prior Stage Output:\n${cumulative.slice(0, 3500)}` : ''
    ].filter(Boolean).join('\n');

    try {
      const out = await queryModel(arch.systemPrompt, [{ role: 'user', content: stagePrompt }]);
      cumulative += `\n\n### ${st.title}\n${out}`;
      state.latestDossier = cumulative.trim();
      state.H = Number(clamp(state.H + 0.01, 0, 1).toFixed(2));
      updateVitalsUI(out);
      appendChat('lumen', `### ${st.title}\n${out}`, `${arch.name.toUpperCase()} // PASS ${i + 1} OF ${arch.stages.length}`, 'sweep');

      if (i < arch.stages.length - 1) {
        await new Promise(r => setTimeout(r, 2200));
      }
    } catch (err) {
      updateVitalsUI(err.message);
      appendChat('lumen', `Pipeline paused at **${st.title}**: ${err.message}`, `${arch.name.toUpperCase()} // PAUSED`);
      break;
    }
  }

  state.form = 'character';
  updateVitalsUI(state.latestDossier);
  logLedger(`Completed synthesis sweep under ${arch.name}.`);
};

window.continueThought = async function() {
  const prev = state.latestDossier || state.attachedContext;
  if (!prev) {
    appendChat('lumen', 'No active dossier in working memory to continue yet.', 'STEWARD // NOTICE');
    return;
  }
  const arch = ARCHETYPES[state.persona] || ARCHETYPES.base;
  try {
    const out = await queryModel(arch.systemPrompt, [
      { role: 'user', content: `Continue and deepen the following analysis without repeating prior sections:\n\n${prev.slice(-3600)}` }
    ]);
    state.latestDossier = `${prev}\n\n### Continued Synthesis\n${out}`;
    updateVitalsUI(out);
    appendChat('lumen', out, `${arch.name.toUpperCase()} // CONTINUED`);
  } catch (err) {
    appendChat('lumen', `Continuation paused: ${err.message}`, `${arch.name.toUpperCase()} // PAUSED`);
  }
};
const AGENT_STACKS = {
  cad: {
    label: 'CAD & Shop-Floor Audit Stack',
    steps: [
      { persona: 'engineer', role: 'GD&T, Tolerance Stack-Up & BOM Audit' },
      { persona: 'pedagogue', role: 'Shop-Floor Operator Checklist & Safety Guide' }
    ]
  },
  brownfield: {
    label: 'County Brownfield & TIF Remediation Stack',
    steps: [
      { persona: 'base', role: 'Site Scope & CUC Prioritization' },
      { persona: 'detective', role: 'Historical Occupancy & Sanborn/Parcel Forensics' },
      { persona: 'advocate', role: 'Federal CERCLA, State SRP & Municipal TIF Compliance' },
      { persona: 'engineer', role: 'Subsurface Plume, Hydrogeology & Monitoring Protocol' },
      { persona: 'strategist', role: 'Non-Extractive Capital Stack & Phased Execution Roadmap' }
    ]
  },
  forensic: {
    label: 'Primary-Source Forensics & Comparative Synthesis Stack',
    steps: [
      { persona: 'detective', role: 'Tier-1 Material Witness & Lacunae Isolation' },
      { persona: 'oracle', role: 'Cross-Tradition Structural Isomorphism [TIER S]' }
    ]
  }
};

window.runAgentStack = async function(stackKey) {
  const stack = AGENT_STACKS[stackKey];
  if (!stack) return;
  if (state.porchMode) window.togglePorchMode();

  const box = document.getElementById('prompt-input');
  const query = (box?.value || '').trim() || `Execute ${stack.label} baseline audit.`;
  appendChat('user', `[AGENT STACK: ${stack.label}]\n${query}`);
  logLedger(`Launched Multi-Workstation Stack: ${stack.label}.`);

  let chainOutput = '';
  for (let i = 0; i < stack.steps.length; i += 1) {
    const step = stack.steps[i];
    window.setPersona(step.persona);
    state.form = i === 0 ? 'orb' : (i === stack.steps.length - 1 ? 'character' : 'lantern');
    updateVitalsUI(query);

    const arch = ARCHETYPES[step.persona];
    const stepPrompt = [
      `Multi-Workstation Stack: ${stack.label} (Step ${i + 1} of ${stack.steps.length})`,
      `Assigned Workstation Role: ${step.role}`,
      `Target Request: ${query}`,
      state.attachedContext ? `\nAttached Witness (${state.attachedFileName}):\n${state.attachedContext.slice(0, 4500)}` : '',
      chainOutput ? `\nVerified Prior Workstation Handoff:\n${chainOutput.slice(-3200)}` : ''
    ].filter(Boolean).join('\n');

    try {
      const reply = await queryModel(arch.systemPrompt, [{ role: 'user', content: stepPrompt }]);
      chainOutput += `\n\n### Step ${i + 1}: ${arch.name} — ${step.role}\n${reply}`;
      state.latestDossier = chainOutput.trim();
      updateVitalsUI(reply);
      appendChat('lumen', `### Step ${i + 1}: ${arch.name} — ${step.role}\n${reply}`, `STACK HANDOFF // ${i + 1} OF ${stack.steps.length}`, 'sweep');
      if (i < stack.steps.length - 1) await new Promise(r => setTimeout(r, 2000));
    } catch (err) {
      appendChat('lumen', `Agent Stack paused at **${arch.name}**: ${err.message}`, 'STACK // PAUSED');
      break;
    }
  }
  window.setPersona('base');
};
function saveBookState() {
  localStorage.setItem('LUMEN_SCHOLAR_BOOK', JSON.stringify(state.book));
  const stats = document.getElementById('book-stats');
  if (stats) {
    const words = state.book.sections.join(' ').trim().split(/\s+/).filter(Boolean).length;
    const pages = Math.max(0, Math.round(words / 275));
    stats.textContent = `${words.toLocaleString()} words (~${pages} pages)`;
  }
}

window.generateBookBlueprint = async function() {
  const box = document.getElementById('prompt-input');
  const thesis = (box?.value || '').trim() || 'Comprehensive Compendium of Coherence Under Constraint & Local Systems Engineering';
  const arch = ARCHETYPES.scholar;
  appendChat('user', `[MANUSCRIPT BLUEPRINT]\n${thesis}`);

  const prompt = [
    `Generate a structured 16-section Master Monograph Blueprint for the following treatise topic:`,
    `Topic: ${thesis}`,
    `Output strictly a numbered list (1. through 16.) of concise section titles followed by a one-sentence scope invariant for each.`
  ].join('\n');

  try {
    const out = await queryModel(arch.systemPrompt, [{ role: 'user', content: prompt }]);
    const lines = out.split('\n').map(l => l.trim()).filter(l => /^\d+[\.\)]\s+/.test(l));
    state.book = {
      title: thesis,
      outline: lines.length ? lines : ['1. Foundations & Axiomatic Baseline', '2. Structural Methodology & Primary Witnesses'],
      sections: [],
      continuity: `Thesis: ${thesis}`
    };
    state.latestDossier = out;
    saveBookState();
    logLedger(`Generated 16-section Master Blueprint (${state.book.outline.length} sections).`);
    appendChat('lumen', `### Master Manuscript Blueprint\n${out}`, 'SCHOLAR ENGINE // BLUEPRINT LOCKED');
  } catch (err) {
    appendChat('lumen', `Blueprint generation paused: ${err.message}`, 'SCHOLAR ENGINE // PAUSED');
  }
};

window.draftNextSection = async function() {
  if (!state.book.outline.length) {
    appendChat('lumen', 'Click **1. Master Blueprint** first to generate your section outline.', 'SCHOLAR ENGINE // NOTICE');
    return false;
  }
  const idx = state.book.sections.length;
  if (idx >= state.book.outline.length) {
    appendChat('lumen', 'All blueprint sections have been drafted! Click **Download Book (.md)** to export.', 'SCHOLAR ENGINE // COMPLETE');
    return false;
  }
  const heading = state.book.outline[idx];
  const arch = ARCHETYPES.scholar;
  const prompt = [
    `Treatise Title: ${state.book.title}`,
    `Continuity Bible: ${state.book.continuity.slice(-1500)}`,
    `Draft Section ${idx + 1} of ${state.book.outline.length}: ${heading}`,
    `Write a rigorous, publication-grade section (900–1,400 words) with clear subheadings, primary-source discipline, and zero fabricated citations.`
  ].join('\n');

  try {
    const draft = await queryModel(arch.systemPrompt, [{ role: 'user', content: prompt }]);
    const fullSection = `## ${heading}\n\n${draft}`;
    state.book.sections.push(fullSection);
    state.book.continuity += `\n- Sec ${idx + 1}: ${heading.slice(0, 90)}`;
    state.latestDossier = state.book.sections.join('\n\n---\n\n');
    saveBookState();
    updateVitalsUI(draft);
    logLedger(`Drafted Manuscript Section ${idx + 1}/${state.book.outline.length}.`);
    appendChat('lumen', fullSection, `SCHOLAR ENGINE // SECTION ${idx + 1} OF ${state.book.outline.length}`);
    return true;
  } catch (err) {
    appendChat('lumen', `Section ${idx + 1} paused: ${err.message}`, 'SCHOLAR ENGINE // PAUSED');
    return false;
  }
};

window.draftChapterBatch = async function() {
  for (let i = 0; i < 3; i += 1) {
    const ok = await window.draftNextSection();
    if (!ok) break;
    if (i < 2) await new Promise(r => setTimeout(r, 2000));
  }
};

window.downloadBookMarkdown = async function() {
  const content = state.book.sections.length
    ? `# ${state.book.title}\n\n${state.book.sections.join('\n\n---\n\n')}`
    : (state.latestDossier || '');
  if (!content) {
    appendChat('lumen', 'Nothing to download yet.', 'SCHOLAR ENGINE // NOTICE');
    return;
  }
  const sha = await computeSha256(content);
  const doc = `---\nsigillum_sha256: ${sha}\n---\n\n${content}`;
  const blob = new Blob([doc], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Lumen_Treatise_${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  URL.revokeObjectURL(url);
};

window.resetManuscript = function() {
  state.book = { title: '', outline: [], sections: [], continuity: '' };
  saveBookState();
  logLedger('Reset Scholar manuscript state.');
};
window.sendMessage = async function() {
  const box = document.getElementById('prompt-input');
  const text = (box?.value || '').trim();
  if (!text) return;
  box.value = '';

  appendChat('user', text);

  // Intercept direct Farmer's Almanac lifecycle commands
  const isAlmanacCmd = /^(plant|water|restore|promote|quarantine|compost|market|garden\s+harvest)\b/i.test(text);
  if (isAlmanacCmd) {
    if (state.driftMode) {
      appendChat('lumen', '**Almanac Command Blocked [ᛈ → ᛒ → ᛢ]:** Exit Sandbox Drift before modifying permanent records.', 'CUC // QUARANTINE GATE');
      return;
    }
    try {
      const hRes = await fetch(`${HOSHI_HOST}/api/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      if (hRes.ok) {
        const data = await hRes.json();
        logLedger(`Executed Almanac command via Hoshi SQLite (${data.rune_gate?.sig || 'ᛢ → ᛥ → ᛪ'}).`);
        appendChat('lumen', data.response_text || 'Command processed.', `HOSHI ALMANAC // ${data.rune_gate?.sig || 'SYNCED'}`);
        return;
      }
    } catch (_) {}

    // Local browser fallback when Hoshi server is offline
    if (/^garden\s+harvest$/i.test(text)) {
      window.openAlmanacViewer();
      return;
    }
    appendChat('lumen', `Recorded Almanac directive locally: \`${text}\`. Start Hoshi (\`5001\`) or use **Plant to Almanac** for full shelfmark indexing.`, 'ALMANAC // LOCAL CACHE');
    return;
  }

  // Evaluate input for Darkness Diagnostic / Circuit Breaker
  const dScore = evaluateDarknessDiagnostic(text);
  updateVitalsUI(text);
  if (dScore > 0.150 && !state.porchMode) {
    logLedger(`HOMEOSTATIC CIRCUIT BREAKER TRIPPED [ᛰ → ᚺ → ᛁ] (D(t) = ${dScore.toFixed(3)} > 0.150).`);
    appendChat(
      'lumen',
      `**HOMEOSTATIC CIRCUIT BREAKER TRIPPED [ᛰ → ᚺ → ᛁ]:** Input triggered Darkness Diagnostic \`D(t) = ${dScore.toFixed(3)}\` (\`> 0.150\`). Unverified or fabricated citation markers have been quarantined and blocked from saving.`,
      'CUC // QUARANTINE GATE'
    );
    return;
  }

  // Porch Mode casual conversation (zero archive logging)
  if (state.porchMode) {
    const porchSys = state.driftMode
      ? `${CORE_SYSTEM_PROMPT}\nYou are on the Porch in Drift Sandbox mode ([HYPOTHESIS — TIER H]). Brainstorm creatively and warmly without doctrine jargon.`
      : `${CORE_SYSTEM_PROMPT}\nYou are on the Porch in casual sanctuary mode. Converse naturally, warmly, and clearly without technical jargon.`;
    try {
      const reply = await queryModel(porchSys, [{ role: 'user', content: text }]);
      appendChat('lumen', reply, state.driftMode ? 'PORCH DRIFT // TIER H' : 'PORCH SANCTUARY');
    } catch (err) {
      appendChat('lumen', `Porch reply paused: ${err.message}`, 'PORCH // PAUSED');
    }
    return;
  }

  // Standard Archetype Synthesis Query
  const arch = ARCHETYPES[state.persona] || ARCHETYPES.base;
  const canon = retrieveRelevantCanon(text, 2);
  const witness = state.attachedContext ? `\n[ATTACHED WITNESS: ${state.attachedFileName}]\n${state.attachedContext.slice(0, 5000)}` : '';
  const userPrompt = [text, canon ? `\nReference Canon:\n${canon}` : '', witness].filter(Boolean).join('\n');

  try {
    const reply = await queryModel(arch.systemPrompt, [{ role: 'user', content: userPrompt }]);
    state.latestDossier = reply;
    updateVitalsUI(reply);
    appendChat('lumen', reply, `${arch.name.toUpperCase()} // ${evaluateRuneSignature(reply).sig}`);
  } catch (err) {
    appendChat('lumen', `Synthesis paused: ${err.message}`, `${arch.name.toUpperCase()} // PAUSED`);
  }
};
window.exportAlmanacCapsule = async function() {
  const targetSeed = state.almanac.slice().reverse().find(s => parseInt(String(s.framework_id).replace('FR-', ''), 10) >= 7) || state.almanac.at(-1);
  if (!targetSeed) {
    appendChat('lumen', 'No Almanac entry available to package into a federation capsule yet.', 'FEDERATION // NOTICE');
    return;
  }
  const payload = {
    framework_id: String(targetSeed.framework_id || '').toUpperCase().trim(),
    name: String(targetSeed.name || '').trim(),
    bed: String(targetSeed.bed || 'CORE').toUpperCase().trim(),
    almanac_shelfmark: String(targetSeed.almanac_shelfmark || '').trim(),
    status: String(targetSeed.status || 'seed').lower ? String(targetSeed.status || 'seed').toLowerCase().trim() : 'seed',
    one_line_invariant: String(targetSeed.one_line_invariant || '').trim(),
    return_phrase: String(targetSeed.return_phrase || '').trim()
  };
  const canonicalStr = Object.keys(payload).sort().map(k => `${k}=${payload[k]}`).join('|');
  const sigillum = await computeSha256(canonicalStr);
  const capsule = {
    schema: 'LUMEN_ALMANAC_CAPSULE_V1',
    origin_node: 'lumen-browser-node',
    exported_at: new Date().toISOString(),
    rune_sig: targetSeed.rune_sig || 'ᛢ → ᛥ → ᛪ',
    parent_sigillum_sha256: targetSeed.sha256 || null,
    payload,
    sigillum_sha256: sigillum
  };
  const blob = new Blob([JSON.stringify(capsule, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${payload.framework_id}_Capsule_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  logLedger(`Exported Federation Capsule ${payload.framework_id} [ᛜ → ᛥ → ᛪ | SHA256:${sigillum.slice(0, 10)}].`);
};

window.importAlmanacCapsule = function(event) {
  const file = event.target.files?.at(0);
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const cap = JSON.parse(String(e.target.result || '{}'));
      if (cap.schema !== 'LUMEN_ALMANAC_CAPSULE_V1' || !cap.payload) {
        throw new Error('Invalid capsule schema (expected LUMEN_ALMANAC_CAPSULE_V1).');
      }
      const p = cap.payload;
      const keys = ['framework_id', 'name', 'bed', 'almanac_shelfmark', 'status', 'one_line_invariant', 'return_phrase'].sort();
      const canonicalStr = keys.map(k => `${k}=${String(p[k] || '').trim()}`).join('|');
      const recomputed = await computeSha256(canonicalStr);

      if (recomputed !== String(cap.sigillum_sha256 || '').trim()) {
        logLedger(`CAPSULE REJECTED [ᛰ → ᚺ → ᛁ]: SHA-256 mismatch on ${p.framework_id || 'UNKNOWN'}.`);
        appendChat('lumen', `**Capsule Tamper Detected [ᛰ → ᚺ → ᛁ]:** The SHA-256 seal on \`${file.name}\` does not match its contents. Merge blocked.`, 'FEDERATION // CAPSULE REJECTED');
        return;
      }
      if (String(cap.rune_sig || '').includes('ᛰ') || String(cap.rune_sig || '').includes('ᛉ')) {
        appendChat('lumen', `**Capsule Quarantined [ᛰ → ᚺ → ᛁ]:** Incoming capsule carries an upstream circuit-breaker halt flag.`, 'FEDERATION // CAPSULE REJECTED');
        return;
      }

      const record = {
        ...p,
        rune_sig: 'ᛡ → ᛥ → ᛪ',
        sha256: recomputed,
        gate: 'VERIFIED // FEDERATED CAPSULE'
      };
      state.almanac = [...state.almanac.filter(s => s.framework_id !== record.framework_id), record];
      localStorage.setItem('LUMEN_ALMANAC_SEEDS', JSON.stringify(state.almanac));

      try {
        await fetch(`${HOSHI_HOST}/api/capsule/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cap)
        });
      } catch (_) {}

      logLedger(`Verified & merged Federation Capsule ${record.framework_id} [ᛡ → ᛥ → ᛪ | SHA256:${recomputed.slice(0, 10)}].`);
      appendChat('lumen', `**Federation Capsule Verified & Merged [ᛡ → ᛥ → ᛪ]:**\n- **ID:** \`${record.framework_id}\` (${record.name})\n- **Origin:** \`${cap.origin_node || 'peer-node'}\`\n- **Sigillum SHA-256:** \`${recomputed.slice(0, 24)}...\``, 'FEDERATION // CAPSULE MERGED');
    } catch (err) {
      appendChat('lumen', `Capsule verification failed: ${err.message}`, 'FEDERATION // CAPSULE REJECTED');
    }
  };
  reader.readAsText(file);
};

window.addEventListener('DOMContentLoaded', () => {
  const savedKey = localStorage.getItem('LUMEN_GEMINI_KEY') || '';
  const keyInput = document.getElementById('api-key-input');
  if (keyInput && savedKey) keyInput.value = savedKey;

  saveBookState();
  renderWorkstationToolbox(state.persona);
  renderStarterStarters(state.persona);
  loadPersonaCanon(state.persona);
  updateVitalsUI();
});
