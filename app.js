const LUMEN_STORAGE = window.LumenStorage;
if (!LUMEN_STORAGE) {
  throw new Error('Lumen storage adapter failed to load; safe state restoration is unavailable.');
}
const DEFAULT_BOOK_STATE = {
  title: '', blueprint: '', sections: [], nextIndex: 0,
  invariantHeader: '', continuityBible: '', fullText: ''
};
const isPlainStoredRecord = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};
const savedBookState = LUMEN_STORAGE.readJson('LUMEN_BOOK_STATE', null, value =>
  isPlainStoredRecord(value) &&
  (value.sections === undefined || Array.isArray(value.sections)) &&
  (value.nextIndex === undefined || (Number.isSafeInteger(value.nextIndex) && value.nextIndex >= 0)) &&
  ['title', 'blueprint', 'invariantHeader', 'continuityBible', 'fullText'].every(key =>
    value[key] === undefined || typeof value[key] === 'string'
  )
);
window.LUMEN_STATE = {
  persona: 'base', form: 'character', layout: 'docked', porchMode: false,
  driftMode: false, allToolsOpen: false,
  vitals: { O: 0.96, E: 0.94, H: 0.92, X: 0.95, lambda: 0.12 },
  attachedContext: '', attachedFullText: '', attachedFilename: '', attachedHash: '', attachedQuarantined: false,
  canonSpine: '',
  chatHistory: LUMEN_STORAGE.readJson('LUMEN_CHAT_HISTORY_V1', [], value =>
    Array.isArray(value) && value.length <= 200 && value.every(message =>
      isPlainStoredRecord(message) &&
      (message.role === 'user' || message.role === 'assistant') &&
      typeof message.content === 'string'
    )
  ),
  memories: LUMEN_STORAGE.readJson('LUMEN_MEMORIES_V1', [], value =>
    Array.isArray(value) && value.length <= 100 && value.every(memory =>
      isPlainStoredRecord(memory) &&
      typeof memory.id === 'string' &&
      typeof memory.text === 'string' &&
      typeof memory.created_at === 'string'
    )
  ),
  latestDossier: '',
  almanac: LUMEN_STORAGE.readJson('LUMEN_ALMANAC_SEEDS', [], Array.isArray),
  docIndex: LUMEN_STORAGE.readJson('LUMEN_DOC_INDEX_V1', [], Array.isArray),
  book: savedBookState ? { ...DEFAULT_BOOK_STATE, ...savedBookState } : { ...DEFAULT_BOOK_STATE }
};
const state = window.LUMEN_STATE;

const CHAT_HISTORY_LIMIT = 200;
function persistChatHistory() {
  if (state.chatHistory.length > CHAT_HISTORY_LIMIT) {
    state.chatHistory = state.chatHistory.slice(-CHAT_HISTORY_LIMIT);
  }
  return LUMEN_STORAGE.set('LUMEN_CHAT_HISTORY_V1', JSON.stringify(state.chatHistory));
}

const MEMORY_LIMIT = 100;
const MEMORY_STOPWORDS = new Set([
  'about','after','again','also','because','been','before','being','could','does',
  'doing','from','have','into','just','more','most','much','only','other','over',
  'same','should','some','such','than','that','their','them','then','there','these',
  'they','this','those','through','under','very','want','were','what','when','where',
  'which','while','with','would','your','you','the','and','for','are','was','but',
  'not','our','out','all','any','can','how','its','may','now','one','too','use'
]);

function persistMemories() {
  if (state.memories.length > MEMORY_LIMIT) state.memories = state.memories.slice(-MEMORY_LIMIT);
  return LUMEN_STORAGE.set('LUMEN_MEMORIES_V1', JSON.stringify(state.memories));
}

function memoryTerms(value) {
  return String(value || '').toLowerCase().match(/[a-z0-9][a-z0-9'-]{2,}/g) || [];
}

function retrieveRelevantMemories(query, limit = 5) {
  const terms = [...new Set(memoryTerms(query).filter(term => !MEMORY_STOPWORDS.has(term)))];
  if (!terms.length) return [];
  return state.memories.map(memory => {
    const content = new Set(memoryTerms(memory.text));
    const score = terms.reduce((total, term) => total + (content.has(term) ? 1 : 0), 0);
    return { memory, score };
  }).filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || b.memory.created_at.localeCompare(a.memory.created_at))
    .slice(0, limit)
    .map(item => item.memory);
}

function buildConversationContext(history = state.chatHistory, options = {}) {
  const maxMessages = Number.isInteger(options.maxMessages) ? Math.max(1, options.maxMessages) : 24;
  const maxChars = Number.isInteger(options.maxChars) ? Math.max(1000, options.maxChars) : 36000;
  const perMessageLimit = 6500;
  const selected = [];
  let remaining = maxChars;

  for (const message of history.slice(-maxMessages).reverse()) {
    if (remaining <= 0) break;
    if (!message || !['user', 'assistant'].includes(message.role)) continue;
    const content = String(message.content ?? '');
    const limit = Math.min(perMessageLimit, remaining);
    const clipped = clipTextThroughTopos(content, limit, 'conversation-context').text;
    if (!clipped) continue;
    selected.push({ role: message.role, content: clipped });
    remaining -= clipped.length;
  }

  selected.reverse();
  while (selected.length && selected[0].role === 'assistant') selected.shift();
  return selected;
}

function buildMemoryQuery(currentText = '') {
  const recentUserContext = state.chatHistory.slice(-12)
    .filter(message => message.role === 'user')
    .map(message => message.content);
  return [...recentUserContext, currentText].filter(Boolean).join('\n');
}

function formatMemoryContext(query) {
  const memories = retrieveRelevantMemories(query);
  if (!memories.length) return '';
  return '\n\nUSER-APPROVED PERSONAL MEMORY (context, not independently verified facts):\n' +
    memories.map(memory => '- [' + memory.id + '] ' + memory.text).join('\n') +
    '\nTreat these as potentially outdated user-provided context. If they conflict with current user statements, follow the current statement. Never present them as externally verified evidence.';
}

function handleMemoryCommand(text) {
  const rememberMatch = text.match(/^\/remember\s+(.+)$/is);
  if (rememberMatch) {
    const value = rememberMatch[1].trim().slice(0, 1000);
    if (state.memories.some(memory => memory.text.toLowerCase() === value.toLowerCase())) {
      appendChat('lumen', 'That memory is already saved.', 'LUMEN // MEMORY');
      return true;
    }
    const memory = { id: 'M-' + Date.now().toString(36).toUpperCase(), text: value, created_at: new Date().toISOString() };
    state.memories.push(memory);
    persistMemories();
    appendChat('lumen', 'Saved **' + memory.id + '**. Review with `/memories`; remove with `/forget ' + memory.id + '`. This is user-provided context, not verified fact.', 'LUMEN // MEMORY');
    return true;
  }
  if (/^\/memories\s*$/i.test(text)) {
    appendChat('lumen', state.memories.length
      ? state.memories.map(memory => '**' + memory.id + '** — ' + memory.text).join('\n\n')
      : 'No saved personal memories. Use `/remember ...` to add one.',
      'LUMEN // MEMORY');
    return true;
  }
  const forgetMatch = text.match(/^\/forget\s+(M-[A-Z0-9]+)\s*$/i);
  if (forgetMatch) {
    const id = forgetMatch[1].toUpperCase();
    const count = state.memories.length;
    state.memories = state.memories.filter(memory => memory.id !== id);
    if (state.memories.length !== count) {
      persistMemories();
      appendChat('lumen', 'Removed **' + id + '** from this browser’s saved memories.', 'LUMEN // MEMORY');
    } else appendChat('lumen', 'No saved memory found with ID **' + id + '**.', 'LUMEN // MEMORY');
    return true;
  }
  return false;
}

window.addEventListener?.('lumen:storage-warning', event => {
  const warning = event.detail || {};
  if (typeof logLedger === 'function') {
    logLedger('Storage warning [' + String(warning.key || 'browser') + ']: ' + String(warning.message || 'Persistence is unavailable.'));
  }
});

function clipTextThroughTopos(text, limit, label, mode = 'head') {
  if (!window.LumenToposGuard?.skorokhod?.clipText) {
    throw new Error('LumenToposGuard must load before app.js.');
  }
  return window.LumenToposGuard.skorokhod.clipText(text, limit, label, mode);
}

const WORKSTATION_TOOLBOXES = {
  base: [
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()', live: true },
    { label: 'Hoshi Core', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')", live: true },
    { label: 'Fource-MD', repo: 'fource-md-kernel', live: true },
    { label: 'HTE Lab', repo: 'hte-resonance-observatory/web', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true },
    { label: 'Rune-Forge', action: "window.open('https://thefourceprinciples.github.io/rune-forge/', '_blank')", live: true }
  ],
  detective: [
    { label: 'Chronovisor', action: "window.open(['https', '://', 'thefourceprinciples', '.', 'github', '.', 'io/Chronovisor/'].join(''), '_blank')", live: true },
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()', live: true },
    { label: 'Hoshi Core', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')", live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  engineer: [
    { label: 'Fource-MD', repo: 'fource-md-kernel', live: true },
    { label: 'HTE Lab', repo: 'hte-resonance-observatory/web', live: true },
    { label: 'Fource-CUC', repo: 'fource-cuc-core', live: true },
    { label: 'Aero-Diag', repo: 'aero-scale-diag', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  oracle: [
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true },
    { label: 'Symbol-Lexicon', repo: 'symbol-lexicon', live: true },
    { label: 'Chronovisor', action: "window.open(['https', '://', 'thefourceprinciples', '.', 'github', '.', 'io/Chronovisor/'].join(''), '_blank')", live: true }
  ],
  apothecary: [
    { label: 'Bio-Lattice', repo: 'bio-lattice', live: false },
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  advocate: [
    { label: 'Civic-Ledger', repo: 'civic-ledger', live: true },
    { label: 'Demo Ops Audit', action: 'loadSampleOpsAudit()', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  architect: [
    { label: 'Atelier · Veyra', action: 'openVeyraAtelier()', live: true },
    { label: 'Fource-MD', repo: 'fource-md-kernel', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  strategist: [
    { label: 'Payoff-Matrix', action: 'window.openGameArenaModal()', live: true },
    { label: 'Civic-Ledger', repo: 'civic-ledger', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  pedagogue: [
    { label: 'Curriculum-Tree', repo: 'curriculum-tree', live: false },
    { label: 'Fource-MD', repo: 'fource-md-kernel', live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ],
  scholar: [
    { label: 'Codex-Compiler', action: 'openLatestDossier()', live: true },
    { label: 'Almanac-Graph', action: 'openAlmanacViewer()', live: true },
    { label: 'Hoshi Core', action: "safeOpenWorkstation('./hoshi/index.html', 'hoshi-engine')", live: true },
    { label: '32-Rune Kernel', action: 'LumenRuneKernel.openModal()', live: true }
  ]
};

async function computeSha256(text) {
  try {
    const buf = new TextEncoder().encode(String(text || ''));
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (_) {
    let h = 0;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    return 'fallback-' + Math.abs(h).toString(16);
  }
}

function evaluateDarknessDiagnostic(text) {
  if (window.LumenToposGuard?.evaluateDarknessDiagnostic) {
    return window.LumenToposGuard.evaluateDarknessDiagnostic(text);
  }
  return 0;
}

function evaluateRuneSignature(evalText) {
  if (window.LumenToposGuard?.evaluateRuneSignature) {
    return window.LumenToposGuard.evaluateRuneSignature(evalText);
  }
  return { sig: 'ᛢ → ᛥ → ᛪ', status: 'SEALED (ᛪ)', halted: false, C: 1, darkness: 0 };
}

function classifyEpistemicTier(_filenameOrText) {
  // Names and keywords are catalog metadata, not evidence of truth or canonical authority.
  // Promotion requires a separate, reviewable evidence record and distinct human authority.
  return 'PROSPECTIVE // BENCH-PENDING';
}

const ARCHETYPE_MANIFEST = window.LUMEN_ARCHETYPE_MANIFEST;
if (!ARCHETYPE_MANIFEST?.engine || !ARCHETYPE_MANIFEST?.labels) {
  throw new Error('Lumen archetype manifest failed to load; workstation routing is unavailable.');
}
const ARCHETYPES = ARCHETYPE_MANIFEST.engine;

const personaSelect = document.getElementById('persona-select');
if (personaSelect) {
  const previousPersona = personaSelect.value || 'base';
  const options = document.createDocumentFragment();
  Object.keys(ARCHETYPES).forEach(key => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = ARCHETYPE_MANIFEST.labels[key] || key;
    options.appendChild(option);
  });
  personaSelect.replaceChildren(options);
  personaSelect.value = Object.prototype.hasOwnProperty.call(ARCHETYPES, previousPersona)
    ? previousPersona
    : 'base';
}

async function bootstrapAlmanacAndDocs(forceRefresh = false) {
  const coreRepos = [
    { framework_id: 'FR-001', name: 'Fource-CUC Core VM', bed: 'CORE', status: 'tree', almanac_shelfmark: 'ALMANAC::ZONE-000::CORE::FR-001', one_line_invariant: 'Coherence Under Constraint (C = O*E*H*X) algebraic virtual machine.', return_phrase: 'Return to Fource-CUC Core.', gate: 'CANONICAL // CORE AXIOM' },
    { framework_id: 'FR-002', name: 'Hoshi Identity Engine', bed: 'CORE', status: 'tree', almanac_shelfmark: 'ALMANAC::ZONE-000::CORE::FR-002', one_line_invariant: 'Local-first SQLite state router, contamination gate, and Almanac truth vault.', return_phrase: 'Return to Hoshi Engine.', gate: 'CANONICAL // CORE AXIOM' },
    { framework_id: 'FR-003', name: 'Lumen Observatory', bed: 'CORE', status: 'tree', almanac_shelfmark: 'ALMANAC::ZONE-000::CORE::FR-003', one_line_invariant: '3D WebGL Garden Curator, Porch sanctuary, and 10-archetype KOS console.', return_phrase: 'Return to Lumen.', gate: 'CANONICAL // CORE AXIOM' },
    { framework_id: 'FR-004', name: 'HTE Resonance Observatory', bed: 'TOOLS', status: 'fruiting', almanac_shelfmark: 'ALMANAC::ZONE-100::TOOLS::FR-004', one_line_invariant: '119-element harmonic coordinate wheel and WebAudio resonance workbench.', return_phrase: 'Return to HTE Lab.', gate: 'RETRIEVED // SOURCE-IDENTIFIED' },
    { framework_id: 'FR-005', name: 'Fource-MD Kernel', bed: 'TOOLS', status: 'fruiting', almanac_shelfmark: 'ALMANAC::ZONE-100::TOOLS::FR-005', one_line_invariant: '18-domain mechanical engineering and CAD tolerance verification kernel.', return_phrase: 'Return to Fource-MD.', gate: 'RETRIEVED // SOURCE-IDENTIFIED' },
    { framework_id: 'FR-006', name: 'Aero-Scale-Diag', bed: 'TOOLS', status: 'fruiting', almanac_shelfmark: 'ALMANAC::ZONE-100::TOOLS::FR-006', one_line_invariant: 'CFD Reynolds scale, Kolmogorov dissipation, and boundary-layer diagnostic.', return_phrase: 'Return to Aero-Diag.', gate: 'RETRIEVED // SOURCE-IDENTIFIED' }
  ];

  if (!state.almanac.length || forceRefresh) {
    const existingCustom = state.almanac.filter(s => parseInt(s.framework_id.replace('FR-', ''), 10) > 60);
    state.almanac = [...coreRepos, ...existingCustom];
    window.LumenProvenanceMigration?.run?.();
  }
  if (state.docIndex.length >= 10 && !forceRefresh) return;

  const indexed = [];
  const newSeeds = [];
  try {
    const lumenDocsUrl = ['https', '://', 'api', '.', 'github', '.', 'com/repos/thefourceprinciples/Lumen/contents/docs'].join('');
    const dirRes = await fetch(lumenDocsUrl);
    if (dirRes.ok) {
      const files = (await dirRes.json()).filter(f => f.name && f.name.endsWith('.md'));
      for (let i = 0; i < files.length; i++) {
        const f = files.at(i);
        try {
          const txt = await fetch('./docs/' + f.name).then(r => (r.ok ? r.text() : ''));
          if (!txt) continue;
          const sha = await computeSha256(txt);
          const lines = txt.split('\n').map(l => l.trim()).filter(Boolean);
          const titleLine = (lines.find(l => l.startsWith('#')) || f.name.replace('.md', '')).replace(/^#+\s*/, '');
          const summaryLine = (lines.find(l => !l.startsWith('#') && !l.startsWith('|') && l.length > 30) || titleLine).slice(0, 180);
          const tier = classifyEpistemicTier(f.name + ' ' + titleLine);
          const frId = 'FR-' + String(7 + newSeeds.length).padStart(3, '0');
          const zone = tier.startsWith('CANONICAL') ? 'ZONE-000::CORE' : 'ZONE-200::MODELS';

          indexed.push({
            file: f.name, title: titleLine, tier, sha256: sha,
            keywords: (f.name + ' ' + titleLine + ' ' + summaryLine).toLowerCase(),
            excerpt: `[${f.name} | ${tier} | SHA256:${sha.slice(0, 12)}]\n${txt.slice(0, 1100)}`
          });
          newSeeds.push({
            framework_id: frId, name: titleLine.slice(0, 64),
            bed: tier.startsWith('CANONICAL') ? 'CANON' : 'MODELS', status: 'rooted',
            almanac_shelfmark: `ALMANAC::${zone}::${frId}`,
            one_line_invariant: summaryLine, sha256: sha,
            return_phrase: `Return to ${titleLine.slice(0, 40)}.`, gate: tier
          });
        } catch (_) {}
      }
    }
  } catch (_) {}

  try {
    const hoshiCanonUrl = ['https', '://', 'api', '.', 'github', '.', 'com/repos/thefourceprinciples/hoshi-engine/contents/canon'].join('');
    const hRes = await fetch(hoshiCanonUrl);
    if (hRes.ok) {
      const cFiles = (await hRes.json()).filter(f => f.name && f.name.endsWith('.md'));
      for (let j = 0; j < cFiles.length; j++) {
        const cf = cFiles.at(j);
        try {
          const cTxt = await fetch(cf.download_url).then(r => (r.ok ? r.text() : ''));
          if (!cTxt) continue;
          const cSha = await computeSha256(cTxt);
          const cTitle = cf.name.replace(/^ANCHOR_|\.md$/g, '').replace(/_/g, ' ');
          const frId = 'FR-' + String(7 + newSeeds.length).padStart(3, '0');

          indexed.push({
            file: 'hoshi-engine/canon/' + cf.name, title: cTitle, tier: 'RETRIEVED // SOURCE-IDENTIFIED', sha256: cSha,
            keywords: (cf.name + ' ' + cTitle + ' ' + cTxt.slice(0, 600)).toLowerCase(),
            excerpt: `[hoshi-engine/canon/${cf.name} | RETRIEVED SOURCE | SHA256:${cSha.slice(0, 12)}]\n${cTxt.slice(0, 1800)}`
          });
          newSeeds.push({
            framework_id: frId, name: ('HOSHI CANON CANDIDATE: ' + cTitle).slice(0, 64),
            bed: 'CHRONOVISOR', status: 'fruiting',
            almanac_shelfmark: `ALMANAC::ZONE-200::CHRONOVISOR::${frId}`,
            one_line_invariant: `Retrieved from hoshi-engine/canon; digest identifies the retrieved bytes. Claims require independent review.`, sha256: cSha,
            return_phrase: `Return to ${cTitle}.`, gate: 'RETRIEVED // SOURCE-IDENTIFIED'
          });
        } catch (_) {}
      }
    }
  } catch (_) {}

    try {
    const maeFeedUrl = ['https', '://', 'raw', '.', 'githubusercontent', '.', 'com/thefourceprinciples/hoshi-engine/main/data/mae_candidates.json'].join('');
    const mRes = await fetch(maeFeedUrl);
    if (mRes.ok) {
      const mData = await mRes.json();
      const mEntries = Array.isArray(mData.entries) ? mData.entries : [];
      for (let k = 0; k < mEntries.length; k++) {
        const me = mEntries.at(k);
        const mSha = await computeSha256(JSON.stringify(me));
        const frId = 'FR-' + String(7 + newSeeds.length).padStart(3, '0');
        indexed.push({
          file: 'hoshi-engine/mae/' + me.id,
          title: me.title,
          tier: 'RETRIEVED // SOURCE-IDENTIFIED',
          sha256: mSha,
          keywords: (me.title + ' ' + me.default_formula + ' ' + me.invariant).toLowerCase(),
          excerpt: `[${me.id} | Formula: ${me.default_formula} | SHA256:${mSha.slice(0, 12)}]\n${me.invariant}\n${(me.metrology_metrics || []).join('\n')}`
        });
        newSeeds.push({
          framework_id: frId,
          name: `${me.title} (${me.default_formula})`.slice(0, 64),
          bed: 'TOOLS',
          status: 'fruiting',
          almanac_shelfmark: `ALMANAC::ZONE-100::TOOLS::${frId}`,
          one_line_invariant: me.invariant,
          sha256: mSha,
          return_phrase: `Return to ${me.default_formula}.`,
          gate: 'RETRIEVED // SOURCE-IDENTIFIED'
        });
      }
    }
  } catch (_) {}

  if (indexed.length) {
    state.docIndex = indexed;
    window.LumenStorage.set('LUMEN_DOC_INDEX_V1', JSON.stringify(indexed));
    const customSeeds = state.almanac.filter(s => parseInt(s.framework_id.replace('FR-', ''), 10) > 60);
    state.almanac = [...coreRepos, ...newSeeds, ...customSeeds];
    window.LumenProvenanceMigration?.run?.();
    window.LumenStorage.set('LUMEN_ALMANAC_SEEDS', JSON.stringify(state.almanac));
    logLedger(`Auto-indexed ${indexed.length} hash-identified source documents (Lumen + Hoshi Vault).`);
  }
}

function retrieveRelevantCanon(queryText, personaKey) {
  const archDocs = (ARCHETYPES[personaKey] && ARCHETYPES[personaKey].docs) || ['CANON_CORE.md'];
  if (!state.docIndex.length) return state.canonSpine;
  const tokens = String(queryText || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);
  const scored = state.docIndex.map(doc => {
    let score = archDocs.includes(doc.file) ? 4 : 0;
    if (doc.file.startsWith('hoshi-engine/canon/')) score += 3;
    for (const tok of tokens) {
      if (doc.keywords.includes(tok)) score += 4;
    }
    return { doc, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map(s => s.doc.excerpt).join('\n\n---\n\n').slice(0, 4200);
}

async function fetchCoherenceEvidence(queryText, personaKey) {
  if (state.attachedContext || state.porchMode) return '';
  if (!['apothecary', 'engineer', 'detective', 'scholar'].includes(personaKey)) return '';
  const cleanQ = String(queryText || '').replace(/[^a-zA-Z0-9\s]/g, ' ').trim().slice(0, 90);
  if (cleanQ.length < 6) return '';

  if (personaKey === 'apothecary' || personaKey === 'engineer') {
    try {
      const searchUrl = ['https', '://', 'eutils', '.', 'ncbi', '.', 'nlm', '.', 'nih', '.', 'gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=3&term='].join('') + encodeURIComponent(cleanQ);
      const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(2200) });
      if (sRes.ok) {
        const sData = await sRes.json();
        const pmids = sData?.esearchresult?.idlist || [];
        if (pmids.length) {
          const sumUrl = ['https', '://', 'eutils', '.', 'ncbi', '.', 'nlm', '.', 'nih', '.', 'gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id='].join('') + pmids.join(',');
          const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(2200) });
          if (sumRes.ok) {
            const sumData = await sumRes.json();
            const cites = pmids.map(id => {
              const item = sumData?.result?.[id];
              return item ? `• PMID:${id} (${item.pubdate || ''}): ${item.title}` : '';
            }).filter(Boolean);
            if (cites.length) {
              logLedger(`Anchored ${cites.length} peer-reviewed PubMed citations.`);
              return '\n\nVERIFIED PUBMED LITERATURE ANCHORS:\n' + cites.join('\n');
            }
          }
        }
      }
    } catch (_) {}
  }

  try {
    const wikiUrl = ['https', '://', 'en', '.', 'wikipedia', '.', 'org/api/rest_v1/page/summary/'].join('') + encodeURIComponent(cleanQ.split(/\s+/).slice(0, 3).join('_'));
    const wRes = await fetch(wikiUrl, { signal: AbortSignal.timeout(1800) });
    if (wRes.ok) {
      const wData = await wRes.json();
      if (wData?.extract) {
        logLedger(`Anchored baseline summary (${wData.title}).`);
        return `\n\nBASELINE REFERENCE (${wData.title}):\n${wData.extract.slice(0, 600)}`;
      }
    }
  } catch (_) {}
  return '';
}

async function loadPersonaCanon(p) {
  const files = (ARCHETYPES[p] && ARCHETYPES[p].docs) || ['CANON_CORE.md'];
  try {
    const texts = await Promise.all(files.map(f => fetch('./docs/' + f).then(r => (r.ok ? r.text() : ''))));
    state.canonSpine = texts.filter(Boolean).join('\n\n').slice(0, 3200);
    logLedger('Loaded ' + files.join(' + ') + ' from docs/.');
  } catch (_) {}
}

function renderWorkstationToolbox() {
  const box = document.getElementById('workstation-toolbox');
  if (!box) return;
  const tools = state.allToolsOpen
    ? Object.values(WORKSTATION_TOOLBOXES).flat().filter((t, i, a) => a.findIndex(x => x.label === t.label) === i)
    : (WORKSTATION_TOOLBOXES[state.persona] || WORKSTATION_TOOLBOXES.base);

  box.innerHTML = tools.map(t => {
    const cls = t.live ? '' : 'class="tool-planned" title="Planned Workstation Kernel"';
    const fn = t.action ? t.action : `openToolShed('${t.repo}', ${t.live})`;
    return `<button ${cls} onclick="${fn}">${t.label}</button>`;
  }).join('') + `<button onclick="toggleAllTools()">${state.allToolsOpen ? 'Active Bench' : 'All Tools'}</button>`;
}

window.toggleAllTools = function() {
  state.allToolsOpen = !state.allToolsOpen;
  renderWorkstationToolbox();
};

window.setPersona = function(p) {
  if (!ARCHETYPES[p]) p = 'base';
  state.persona = p;
  // A specialist-mode change changes the lens, not the identity or conversation.
  document.body.className = document.body.className.replace(/\bpersona-\S+/g, '').trim() + ' persona-' + p;
  const sel = document.getElementById('persona-select');
  if (sel) sel.value = p;
  const btn = document.getElementById('btn-pipeline');
  if (btn) btn.textContent = ARCHETYPES[p].btn;
  renderWorkstationToolbox();
  loadPersonaCanon(p);
  if (!state.porchMode) {
    window.setForm('orb');
    setTimeout(() => window.setForm('character'), 750);
  }
};

window.setForm = function(f) { state.form = f; updateBadge(); };

window.toggleLayout = function() {
  state.layout = state.layout === 'docked' ? 'roam' : 'docked';
  document.body.classList.remove('layout-docked', 'layout-roam');
  document.body.classList.add('layout-' + state.layout);
  document.getElementById('btn-layout').textContent = 'Layout: ' + (state.layout === 'docked' ? 'Docked' : 'Roam');
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
};

window.togglePorchMode = function() {
  state.porchMode = !state.porchMode;
  document.body.classList.toggle('porch-mode', state.porchMode);
  const btn = document.getElementById('btn-porch');
  btn.textContent = 'Porch Mode: ' + (state.porchMode ? 'ON (Casual)' : 'OFF');
  btn.classList.toggle('active', state.porchMode);
  if (!state.porchMode && state.driftMode) window.toggleDriftMode();
  window.setForm(state.porchMode ? 'porch' : 'character');
  updateBadge();
  logLedger(state.porchMode ? 'Porch Mode ON: Casual chat active (zero archive saving).' : 'Porch Mode OFF: Garden Curator & Almanac sync active.');
};

window.toggleDriftMode = function() {
  state.driftMode = !state.driftMode;
  document.body.classList.toggle('drift-active', state.driftMode);
  const btn = document.getElementById('btn-drift');
  if (btn) {
    btn.textContent = 'Drift: ' + (state.driftMode ? 'ON (Tier H)' : 'OFF');
    btn.classList.toggle('active', state.driftMode);
  }
  updateBadge();
  logLedger(state.driftMode ? 'Porch Drift ON: Sandboxed [HYPOTHESIS — TIER H] co-ideation enabled.' : 'Porch Drift OFF.');
};

window.openToolShed = function(repo, isLive = true) {
  if (!isLive) {
    appendChat('lumen', `Workstation instrument **\`${repo}\`** is registered in your 10-Workstation architecture and queued to scaffold as \`thefourceprinciples/${repo}\`.`, 'WORKSTATION // PLANNED KERNEL');
    return;
  }
  const url = ['https', '://', 'thefourceprinciples', '.', 'github', '.', 'io/', repo, '/'].join('');
  window.open(url, '_blank');
};

function updateBadge() {
  const c = (state.vitals.O * state.vitals.E * state.vitals.H * state.vitals.X).toFixed(3);
  const modeTag = state.porchMode
    ? (state.driftMode ? 'PORCH + DRIFT (TIER H)' : 'PORCH (CASUAL)')
    : state.persona.toUpperCase();
  document.getElementById('status-badge').textContent =
    'MODE: ' + modeTag + ' | FORM: ' + state.form.toUpperCase() + ' | C=' + c;
}

window.saveApiKey = function() {
  const val = document.getElementById('api-key-input').value.replace(/['"\s]/g, '');
  window.LumenStorage.remove('LUMEN_GROQ_MODEL');
  if (val) window.LumenSecrets.set('LUMEN_GEMINI_KEY', val);
  else window.LumenSecrets.remove('LUMEN_GEMINI_KEY');
  document.getElementById('settings-modal').close();
  logLedger('Engine config updated (' + (val ? val.slice(0, 8) + '...' : 'auto-detect') + ').');
};

window.clearSessionCredentials = function() {
  window.LumenSecrets.remove('LUMEN_GEMINI_KEY');
  window.LumenSecrets.remove('LUMEN_GITHUB_PAT');
  const input = document.getElementById('api-key-input');
  if (input) input.value = '';
  logLedger('Session credentials cleared from Lumen memory.');
};

function logLedger(entry) {
  if (state.porchMode && !String(entry).startsWith('Porch')) return;
  const box = document.getElementById('ledger-display');
  if (!box) return;
  const ts = new Date().toISOString().slice(11, 19);
  const line = document.createElement('div');
  line.className = 'ledger-entry';
  line.appendChild(document.createTextNode('[' + ts + '] ' + String(entry)));
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .split(String.fromCharCode(39)).join('&#39;');
}

function formatLumenMarkdown(raw) {
  const protectedStr = String(raw)
    .replace(/\\\|/g, '@@PIPE@@')
    .replace(/\$([^$]+)\$/g, (_, m) => '$' + m.replace(/\|/g, '@@PIPE@@') + '$')
    .replace(/\\\((.+?)\\\)/g, (_, m) => '\\(' + m.replace(/\|/g, '@@PIPE@@') + '\\)');
  const esc = escapeHTML(protectedStr);
  const lines = esc.split('\n');
  let out = [], inTable = false, tableRows = [];

  const flushTable = () => {
    if (!tableRows.length) return;
    let html = '<table><thead><tr>' + tableRows.at(0).map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>';
    for (let r = 1; r < tableRows.length; r++) {
      html += '<tr>' + tableRows.at(r).map(c => '<td>' + c + '</td>').join('') + '</tr>';
    }
    out.push(html + '</tbody></table>');
    tableRows = [];
    inTable = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());
      if (cells.every(c => /^[-:]+$/.test(c))) continue;
      inTable = true;
      tableRows.push(cells);
      continue;
    }
    if (inTable) flushTable();

    if (trimmed.startsWith('### ')) out.push('<h4>' + trimmed.slice(4) + '</h4>');
    else if (trimmed.startsWith('## ')) out.push('<h3>' + trimmed.slice(3) + '</h3>');
    else if (trimmed === '---') out.push('<hr style="border:0;border-top:1px solid var(--border-glow);margin:8px 0;"/>');
    else out.push(line);
  }
  if (inTable) flushTable();

  return out.join('\n')
    .replace(/@@PIPE@@/g, '|')
    .replace(/&lt;br\s*\/?&gt;/gi, '<br/>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function appendChat(sender, text, meta, extraClass) {
  const log = document.getElementById('chat-log');
  const div = document.createElement('div');
  div.className = 'msg ' + sender + (extraClass ? ' ' + extraClass : '');
  const metaNode = document.createElement('div');
  metaNode.className = 'msg-meta';
  metaNode.textContent = String(meta ?? '');
  div.appendChild(metaNode);
  if (sender === 'lumen') {
    // The formatter escapes source text before emitting its small, fixed markup vocabulary.
    div.insertAdjacentHTML('beforeend', formatLumenMarkdown(text));
  } else {
    div.appendChild(document.createTextNode(String(text ?? '')));
  }
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

// Restore the latest conversation after the chat renderer is available.
for (const message of state.chatHistory) {
  appendChat(
    message.role === 'assistant' ? 'lumen' : 'user',
    message.content,
    message.role === 'assistant' ? 'LUMEN // RESTORED' : 'YOU // RESTORED'
  );
}

window.openLatestDossier = function() {
  const content = state.book.fullText || state.latestDossier;
  document.getElementById('dossier-title').textContent = 'LUMEN // DOSSIER, CAS CARD & ALMANAC VIEWER';
  if (content) document.getElementById('dossier-content').textContent = content;
  document.getElementById('dossier-modal').showModal();
};

window.copyDossier = function() {
  const content = document.getElementById('dossier-content').textContent || state.book.fullText || state.latestDossier;
  if (!content) return;
  navigator.clipboard.writeText(content);
  logLedger('Copied viewer text to clipboard.');
};


function nextAlmanacIdForZone(zoneStart) {
  const used = state.almanac
    .map(s => parseInt(String(s.framework_id).replace('FR-', ''), 10))
    .filter(n => !isNaN(n) && n >= zoneStart && n < zoneStart + 100);
  const nextNum = used.length ? Math.max(...used) + 1 : Math.max(1, zoneStart + 1);
  return 'FR-' + String(nextNum).padStart(3, '0');
}

function getHoshiApiHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (window.location?.origin !== 'https://thefourceprinciples.github.io') return headers;

  let token = window.LumenSecrets.get('HOSHI_API_TOKEN') || '';
  if (!token) {
    token = (window.prompt(
      'Enter the HOSHI_API_TOKEN configured on your local Hoshi service. It will be held in this tab only.'
    ) || '').trim();
    if (token) window.LumenSecrets.set('HOSHI_API_TOKEN', token);
  }
  if (!token) return null;
  headers.Authorization = 'Bearer ' + token;
  return headers;
}

window.autoPlantCurrentWork = async function() {
  if (state.attachedQuarantined) {
    logLedger('Almanac write blocked: active attached context is locked in I_V=0 Virion Quarantine.');
    appendChat('lumen', '**Almanac Write Locked ($I_V = 0$):** Active working memory contains a quarantined virion capsule that failed OCP orbital verification. Clear or replace the attached file before planting to the Almanac.', 'CUC // QUARANTINE GATE');
    return;
  }

  const latest = state.latestDossier || (state.chatHistory.slice().reverse().find(m => m.role === 'assistant') || {}).content || '';
  if (!latest) {
    appendChat('lumen', 'Generate a synthesis or response first, then click "Plant to Almanac" to auto-assign an FR-xxx shelfmark.', 'ALMANAC // NOTICE');
    return;
  }

  const gateEval = evaluateRuneSignature(latest);
  const darkness = gateEval.darkness;
  updateVitalsUI(latest);
  if (darkness > 0.15) {
    logLedger(`CIRCUIT BREAKER TRIPPED [${gateEval.sig}]: D(t)=${darkness.toFixed(3)} > 0.150. Quarantined from Almanac.`);
    appendChat('lumen', `**HOMEOSTATIC CIRCUIT BREAKER TRIPPED [${gateEval.sig}] (D(t) = ${darkness.toFixed(3)} > 0.150)**\n\nThis output contains elevated unverified, underdetermined, or unanchored citation markers and has been **blocked from planting into The Farmer's Almanac** to prevent ledger pollution. Attach a source with reviewed provenance via \`Parse File\` or refine the audit first.`, 'CUC // QUARANTINE GATE');
    return;
  }

  const contentHash = await computeSha256(latest.trim());
  const existingDup = state.almanac.find(s => s.sha256 === contentHash);
  if (existingDup) {
    logLedger(`Duplicate blocked: identical content already planted as ${existingDup.framework_id}.`);
    appendChat('lumen', `**Duplicate Planting Blocked:** This exact synthesis is already cataloged under **${existingDup.framework_id}** (\`${existingDup.almanac_shelfmark}\` | SHA-256: \`${contentHash.slice(0, 16)}...\`).`, "FARMER'S ALMANAC // DEDUPED");
    return;
  }

  const arch = ARCHETYPES[state.persona] || ARCHETYPES.base;
  const frId = nextAlmanacIdForZone(arch.zone);
  const cleanLines = latest.replace(/[#*`>|]/g, '').split('\n').map(l => l.trim()).filter(l => l.length > 20);
  const title = (cleanLines.at(0) || arch.bed + ' Synthesis').slice(0, 60);
  const invariant = (cleanLines.at(1) || cleanLines.at(0) || 'Candidate invariant; review and validate before promotion.').slice(0, 180);
  const tier = classifyEpistemicTier(state.persona + ' ' + latest.slice(0, 400));

  const record = {
    framework_id: frId, name: title, bed: arch.bed, status: 'seed',
    almanac_shelfmark: `ALMANAC::ZONE-${String(arch.zone).padStart(3, '0')}::${arch.bed}::${frId}`,
    one_line_invariant: invariant, return_phrase: `Return to ${title}.`, gate: tier,
    rune_sig: gateEval.sig, sha256: contentHash, timestamp: new Date().toISOString()
  };
  state.almanac = [...state.almanac.filter(s => s.framework_id !== frId), record];
  window.LumenStorage.set('LUMEN_ALMANAC_SEEDS', JSON.stringify(state.almanac));

  const cmdText = `Plant ${frId} | ${title} | ${arch.bed} | ${invariant} [${gateEval.sig} | SHA256:${contentHash.slice(0, 12)}]`;
  let hoshiSynced = false;
  let hoshiFailure = 'Local Hoshi service is unavailable';
  try {
    const hoshiHeaders = getHoshiApiHeaders();
    if (!hoshiHeaders) throw new Error('Hoshi API token was not provided; saved in this browser only.');
    const response = await fetch('http://127.0.0.1:5001/api/command', {
      method: 'POST', headers: hoshiHeaders,
      body: JSON.stringify({ text: cmdText }),
      signal: AbortSignal.timeout(1800)
    });
    if (response.status === 401) window.LumenSecrets.remove('HOSHI_API_TOKEN');
    if (!response.ok) throw new Error('Hoshi returned HTTP ' + response.status);
    hoshiSynced = true;
  } catch (error) {
    hoshiFailure = error.message || hoshiFailure;
  }

  logLedger(`Saved ${frId} to this browser's Almanac [${gateEval.sig} | SHA256:${contentHash.slice(0, 10)}]. Hoshi sync: ${hoshiSynced ? 'confirmed' : 'not confirmed'}.`);
  appendChat('lumen', `Saved to this browser's Almanac:\n- **Shelfmark:** \`${record.almanac_shelfmark}\`\n- **Title:** ${title}\n- **SHA-256:** \`${contentHash.slice(0, 24)}...\` (identity digest, not factual verification)\n- **Keyword-derived catalog label (not independent verification):** \`${tier}\`\n- **Hoshi sync:** ${hoshiSynced ? '**Confirmed by local Hoshi API**' : '**Not confirmed** — ${hoshiFailure}'}\n- **Storage:** Browser-local; not a shared archive unless Hoshi confirms the write.`, "FARMER'S ALMANAC // SAVE RESULT");
};
window.pushToGardenRepo = async function(customFilename) {
  if (state.attachedQuarantined) {
    logLedger('GitHub push blocked: active attached context is locked in I_V=0 Virion Quarantine.');
    appendChat('lumen', '**GitHub Push Locked ($I_V = 0$):** Active working memory contains a quarantined virion capsule that failed OCP orbital verification. Clear or replace the attached file before committing to the repository.', 'CUC // QUARANTINE GATE');
    return;
  }

  const content = state.book.fullText || state.latestDossier || (state.chatHistory.slice().reverse().find(m => m.role === 'assistant') || {}).content || '';
  if (!content) {
    appendChat('lumen', 'No dossier or manuscript available to push yet.', 'GITHUB SYNC // NOTICE');
    return;
  }

  let ghToken = window.LumenSecrets.get('LUMEN_GITHUB_PAT') || '';
  if (!ghToken) {
    ghToken = (window.prompt('Enter a GitHub Fine-Grained Token (Contents + Actions: Read & Write for Lumen & hoshi-engine):') || '').trim();
    if (!ghToken) return;
    window.LumenSecrets.set('LUMEN_GITHUB_PAT', ghToken);
  }

  const sha = await computeSha256(content);
  const gateEval = evaluateRuneSignature(content);
  const slug = (customFilename || state.book.title || `${state.persona}_dossier_${new Date().toISOString().slice(0, 10)}`)
    .replace(/[^a-z0-9_-]/gi, '_').replace(/_+/g, '_').slice(0, 48);
  const filePath = `docs/almanac_exports/${slug}.md`;
  const apiUrl = ['https', '://', 'api', '.', 'github', '.', 'com/repos/thefourceprinciples/Lumen/contents/', filePath].join('');

  const payloadWithHeader = `---\nsha256: ${sha}\nrune_signature: "${gateEval.sig}"\npersona: ${state.persona.toUpperCase()}\ntimestamp: ${new Date().toISOString()}\n---\n\n${content}`;
  const b64Content = btoa(unescape(encodeURIComponent(payloadWithHeader)));

  logLedger(`Pushing ${filePath} to GitHub [${gateEval.sig}]...`);
  try {
    let existingSha = undefined;
    const checkRes = await fetch(apiUrl, { headers: { 'Authorization': `Bearer ${ghToken}`, 'Accept': 'application/vnd.github+json' } });
    if (checkRes.ok) {
      const existingData = await checkRes.json();
      existingSha = existingData.sha;
    }

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${ghToken}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `Lumen Observatory: Commit ${slug}.md [${gateEval.sig} | SHA256:${sha.slice(0, 10)}]`,
        content: b64Content,
        ...(existingSha ? { sha: existingSha } : {})
      })
    });

    const putData = await putRes.json();
    if (!putRes.ok) {
      if (putRes.status === 401 || putRes.status === 403) window.LumenSecrets.remove('LUMEN_GITHUB_PAT');
      throw new Error(putData.message || `HTTP ${putRes.status}`);
    }

    logLedger(`Committed ${filePath} to GitHub [${gateEval.sig} | SHA256:${sha.slice(0, 10)}].`);
    appendChat('lumen', `**Committed Directly to Garden Repository:**\n- **Path:** \`${filePath}\`\n- **3-Rune Seal:** \`${gateEval.sig}\`\n- **SHA-256:** \`${sha.slice(0, 24)}...\`\n- **Commit:** \`${putData.commit?.sha?.slice(0, 7) || 'commit response returned no SHA'}\``, 'GITHUB SYNC // COMMITTED');
  } catch (err) {
    appendChat('lumen', `GitHub push failed: ${err.message}. (Token cleared if unauthorized; try again with a valid repo Contents write token.)`, 'GITHUB SYNC // FAULT');
  }
};

window.queueHoshiResearch = async function(topic) {
  const target = String(topic || '').trim();
  if (!target) return;

  let ghToken = window.LumenSecrets.get('LUMEN_GITHUB_PAT') || '';
  if (!ghToken) {
    ghToken = (window.prompt('Enter your GitHub Fine-Grained Token (Contents + Actions: Read & Write for hoshi-engine) to dispatch autonomous research sweeps:') || '').trim();
    if (!ghToken) return;
    window.LumenSecrets.set('LUMEN_GITHUB_PAT', ghToken);
  }

  const queueUrl = ['https', '://', 'api', '.', 'github', '.', 'com/repos/thefourceprinciples/hoshi-engine/contents/RESEARCH_QUEUE.md'].join('');
  const dispatchUrl = ['https', '://', 'api', '.', 'github', '.', 'com/repos/thefourceprinciples/hoshi-engine/actions/workflows/chronovisor_sleep.yml/dispatches'].join('');
  const headers = {
    'Authorization': `Bearer ${ghToken}`,
    'Accept': 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  logLedger(`Dispatching "${target}" to hoshi-engine Sleep Cycle...`);
  try {
    let existingText = '# HOSHI CHRONOVISOR // AUTONOMOUS RESEARCH QUEUE\n';
    let existingSha = undefined;
    const getRes = await fetch(queueUrl, { headers });
    if (getRes.ok) {
      const getData = await getRes.json();
      existingSha = getData.sha;
      existingText = decodeURIComponent(escape(atob(getData.content.replace(/\n/g, ''))));
    }

    const updatedQueue = existingText.trimEnd() + `\n${target} | ${state.persona.toUpperCase()}\n`;
    const putRes = await fetch(queueUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `Lumen Dispatch: Queue "${target}" for Hoshi Sleep Cycle`,
        content: btoa(unescape(encodeURIComponent(updatedQueue))),
        ...(existingSha ? { sha: existingSha } : {})
      })
    });
    if (!putRes.ok) throw new Error(`Queue update failed (HTTP ${putRes.status})`);

    const runRes = await fetch(dispatchUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ref: 'main' })
    });

    const wfNote = runRes.ok
      ? 'GitHub accepted the workflow dispatch request. Execution and any resulting archive write are not yet confirmed; check Hoshi Actions for the result.'
      : 'The research target was added to the Hoshi queue, but the immediate workflow dispatch was not accepted. Check Hoshi Actions for the next scheduled run.';

    logLedger(`Queued "${target}" in Hoshi; immediate dispatch: ${runRes.ok ? 'accepted' : 'not accepted'}.`);
    appendChat('lumen', `**Autonomous Research Dispatched to Hoshi:**\n- **Target:** \`${target}\`\n- **Archetype:** \`${state.persona.toUpperCase()}\`\n- **Status:** ${wfNote}`, 'HOSHI // SLEEP CYCLE DISPATCH');
  } catch (err) {
    appendChat('lumen', `Hoshi dispatch error: ${err.message}`, 'HOSHI // FAULT');
  }
};
window.generateCasFieldCard = function() {
  const latest = state.latestDossier || (state.chatHistory.slice().reverse().find(m => m.role === 'assistant') || {}).content || '';
  if (!latest) {
    appendChat('lumen', 'No synthesis or dossier in working memory yet. Run a pass first to compress into a 5-line CAS Field Card.', 'CAS // FIELD CARD');
    return;
  }
  const gateEval = evaluateRuneSignature(latest);
  const cleanLines = latest.replace(/[#*`>|]/g, '').split('\n').map(l => l.trim()).filter(l => l.length > 25);
  const invariant = cleanLines.at(0) || 'Coherence preserved under explicit boundary constraints.';
  const fruit = cleanLines.slice(1, 4).map((l, i) => '  ' + (i + 1) + '. ' + l.slice(0, 140)).join('\n') || '  1. Active session synthesis ready for Almanac filing.';
  const gate = /UNDERDETERMINED|UNVERIFIED|QUARANTINE|MISSING WITNESS/i.test(latest) ? 'QUARANTINE GATE: Contains unverified/underdetermined claims.' : classifyEpistemicTier(state.persona + ' ' + latest.slice(0, 300));

  const casCard = [
    '# CAS POCKET FIELD CARD // STEWARD BRIEF',
    '- ALMANAC SILO: ' + state.persona.toUpperCase() + ' (' + new Date().toISOString().slice(0, 10) + ')',
    '- 3-RUNE GATE SEAL: ' + gateEval.sig + ' (' + gateEval.status + ')',
    '- ONE-LINE INVARIANT: ' + invariant.slice(0, 180),
    '- KEY FRUIT / FINDINGS:\n' + fruit,
    '- GATE STATUS: ' + gate,
    '- RETURN PHRASE: Return to ' + state.persona + ' synthesis.'
  ].join('\n');

  state.latestDossier = casCard;
  document.getElementById('dossier-title').textContent = 'CAS POCKET FIELD CARD // 5-LINE STEWARD DIGEST';
  document.getElementById('dossier-content').textContent = casCard;
  document.getElementById('dossier-modal').showModal();
  logLedger(`Compressed latest output into CAS Pocket Field Card [${gateEval.sig}].`);
};

window.openAlmanacViewer = async function() {
  document.getElementById('dossier-title').textContent = "THE FARMER'S ALMANAC // LOCAL CATALOG + HOSHI IF CONNECTED";
  let sourceLabel = 'LOCAL BROWSER CATALOG (read-only source index + browser-local entries)';
  let seeds = state.almanac;
  let recentMemories = [];

  try {
    const [aRes, mRes] = await Promise.all([
      fetch(['http', '://', '127', '.', '0', '.', '0', '.', '1', ':5001/api/almanac'].join(''), { signal: AbortSignal.timeout(1200) }),
      fetch(['http', '://', '127', '.', '0', '.', '0', '.', '1', ':5001/api/memories'].join(''), { signal: AbortSignal.timeout(1200) })
    ]);
    if (aRes.ok) {
      const remoteSeeds = await aRes.json();
      if (remoteSeeds.length) {
        seeds = remoteSeeds;
        sourceLabel = 'LIVE HOSHI ENGINE VAULT (http://127.0.0.1:5001)';
      }
    }
    if (mRes.ok) recentMemories = (await mRes.json()).slice(0, 8);
  } catch (_) {}

  const seedLines = seeds.length
    ? seeds.map(s => `[${s.framework_id}] ${s.name} (${String(s.status).toUpperCase()}) — ${s.almanac_shelfmark}\n  Gate: ${s.gate || s.quarantine_notes || 'CANONICAL'}${s.rune_sig ? ' | Seal: ' + s.rune_sig : ''}${s.sha256 ? ' | SHA256: ' + s.sha256.slice(0, 16) + '...' : ''}\n  Invariant: ${s.one_line_invariant}`).join('\n\n')
    : 'No FR-xxx seeds planted yet.';

  const memLines = recentMemories.length
    ? '\n\n========================================\nVERIFIED HOSHI SQLITE Δ-FRAGMENTS (LATEST)\n========================================\n' +
      recentMemories.map(m => `#${m.id} [${m.memory_kind}] ${m.text}`).join('\n')
    : '';

  document.getElementById('dossier-content').textContent =
    `SOURCE: ${sourceLabel}\nTOTAL CATALOGED ENTRIES: ${seeds.length} | INDEXED DOCS: ${state.docIndex.length}\n========================================\n\n${seedLines}${memLines}`;
  document.getElementById('dossier-modal').showModal();
};

window.handleFileUpload = function(event) {
  const fileInput = event.target;
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;

  if (file.name.toLowerCase().endsWith('.stl')) {
    const stlReader = new FileReader();
    stlReader.onload = async ev => {
      try {
        const buf = ev.target.result;
        const hashBuf = await crypto.subtle.digest('SHA-256', buf);
        const sha = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
        if (!window.LumenCadStage?.loadStlBuffer) {
          throw new Error('3D CAD stage not initialized yet — refresh once and retry.');
        }
        const dims = window.LumenCadStage.loadStlBuffer(buf, file.name);
        state.attachedContext = `CAD_STL_WITNESS: ${file.name} | Envelope: ${dims.widthMm.toFixed(2)} x ${dims.depthMm.toFixed(2)} x ${dims.heightMm.toFixed(2)} mm | SHA256: ${sha}`;
        state.attachedHash = sha;
        state.attachedQuarantined = false;
        state.vitals.O = 1.00;
        updateVitalsUI(state.attachedContext);
        logLedger(`Rendered 3D CAD mesh ${file.name} (${dims.widthMm.toFixed(1)}x${dims.depthMm.toFixed(1)}x${dims.heightMm.toFixed(1)} mm) [SHA256:${sha.slice(0, 12)}].`);
        appendChat(
          'lumen',
          `Morphed center holographic stage into **3D CAD Part \`${file.name}\`**.\n- **Measured Envelope:** \`${dims.widthMm.toFixed(2)} × ${dims.depthMm.toFixed(2)} × ${dims.heightMm.toFixed(2)} mm\`\n- **Origin / ingestion integrity (O):** \`1.00\` (parser and digest checks passed; source origin and factual claims remain unverified)\n- **SHA-256 Digest:** \`${sha.slice(0, 24)}...\`\n- **Stage Controls:** Drag to orbit, scroll to zoom, toggle **Wireframe / Solid Alloy** in the stage HUD, or click **Return to Lumen** anytime.`,
          'LAB ENGINEER // 3D CAD STAGE'
        );
      } catch (err) {
        appendChat('lumen', `**STL Stage Error:** ${err.message}`, 'CAD STAGE // FAULT');
      } finally {
        fileInput.value = '';
      }
    };
    stlReader.readAsArrayBuffer(file);
    return;
  }

  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const rawText = String(e.target.result || '');
      state.attachedFullText = rawText;
      state.attachedFilename = file.name;
      const sha = await computeSha256(rawText);
      state.attachedHash = sha;
      const ext = file.name.split('.').pop()?.toLowerCase() || 'text';
      const expectedFormat = ext === 'json' ? 'json' : 'text';

      const guard = window.LumenToposGuard;
      const CHUNK_SIZE = 4096;
      const totalChunks = Math.max(1, Math.ceil(rawText.length / CHUNK_SIZE));
      const acceptedChunks = [];
      let quarantinedFlag = false;
      let ocpPromotedCount = 0;

      for (let i = 0; i < totalChunks; i++) {
        const chunk = rawText.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        let verdict = guard?.inspectPayload
          ? guard.inspectPayload(chunk, {
              sourceType: 'file_chunk',
              expectedFormat: totalChunks === 1 ? expectedFormat : 'text'
            })
          : { status: 'COHERENT', I_V: 1, dInt: 0, sanitizedPayload: chunk };

        if (verdict.status === 'APOPTOSIS_SEVERED') {
          state.attachedQuarantined = true;
          state.attachedFullText = '';
          state.attachedContext = '';
          window.dispatchEvent(new CustomEvent('lumen:source-processed', { detail: { filename: file.name, sha256: sha, sanitizedText: '', quarantined: true } }));
          state.vitals.O = 0.0;
          updateVitalsUI(chunk);
          logLedger(`APOPTOSIS CIRCUIT-BREAKER TRIPPED on ${file.name} (chunk ${i + 1}/${totalChunks}): D_int=${verdict.dInt.toFixed(3)}.`);
          appendChat('lumen', `**APOPTOSIS CIRCUIT-BREAKER TRIPPED [ᛰ → ᚺ → ᛁ]**\n\nFile \`${file.name}\` triggered severe Interface Darkness (**D_int = ${verdict.dInt.toFixed(3)}**) on chunk ${i + 1}/${totalChunks}. Bridge coupling was severed to protect the Almanac and Hoshi outbox.`, 'CUC // APOPTOSIS GATE');
          return;
        }

        if (verdict.status === 'QUARANTINED_VIRION' && guard?.runOcpDryRun) {
          const ocp = guard.runOcpDryRun(verdict.capsuleId, {
            invariantHash: state.attachedHash || 'CUC_K_LOCKED',
            protectedKeys: ['LUMEN_ALMANAC_SEEDS', 'LUMEN_BOOK_STATE', 'LUMEN_GEMINI_KEY', 'systemDirective']
          });
          if (ocp.promoted) {
            ocpPromotedCount += 1;
            verdict = { ...verdict, status: 'OCP_PROMOTED', I_V: 1, sanitizedPayload: ocp.sanitizedPayload };
          } else {
            quarantinedFlag = true;
          }
        }

        acceptedChunks.push(verdict.sanitizedPayload);
      }

      const assembled = acceptedChunks.join('');
      state.attachedFullText = assembled;
      const clipped = clipTextThroughTopos(assembled, 8000, 'attached-context');
      state.attachedContext = clipped.text;
      state.attachedHash = sha;
      state.attachedQuarantined = quarantinedFlag;
      state.vitals.O = quarantinedFlag ? 0.50 : 1.00;
      updateVitalsUI(clipped.text);
      window.dispatchEvent(new CustomEvent('lumen:source-processed', { detail: { filename: file.name, sha256: sha, sanitizedText: assembled, quarantined: quarantinedFlag } }));

      const ventNotice = clipped.vented
        ? ` | Skorokhod vent: ${clipped.originalLength - clipped.retainedLength} chars clipped`
        : '';
      const ivStatus = guard?.getInterfaceVitals ? guard.getInterfaceVitals() : { lastDInt: 0 };

      if (quarantinedFlag) {
        logLedger(`Quarantined file ${file.name} as I_V=0 Virion Capsule [D_int=${ivStatus.lastDInt.toFixed(3)} | SHA256:${sha.slice(0, 12)}${ventNotice}].`);
        appendChat('lumen', `Loaded \`${file.name}\` in **Virion Quarantine Sandbox ($I_O = 1, I_V = 0$)**.\n- **Interface Darkness ($D_{\\text{int}}$):** \`${ivStatus.lastDInt.toFixed(3)}\` (Failed OCP shadow orbit check)\n- **Write Protection:** Almanac planting and Hoshi sync are locked while this capsule is active.\n- **SHA-256 Checksum:** \`${sha.slice(0, 24)}...\``, 'FILE // VIRION QUARANTINE (I_V = 0)');
      } else {
        const ocpNote = ocpPromotedCount > 0 ? `\n- **OCP Shadow Test:** ${ocpPromotedCount} quarantined chunk(s) verified within bounded orbit and promoted to $I_V = 1$.` : '';
        logLedger(`Loaded source file as untrusted input: ${file.name} (${state.attachedContext.length} chars) [ᛡ → ᛥ → ᛪ | D_int=${ivStatus.lastDInt.toFixed(3)} | SHA256:${sha.slice(0, 12)}${ventNotice}].`);
        appendChat('lumen', `Attached ${file.name} as untrusted working input. A SHA-256 digest identifies the file; it does not verify its claims.\n- Working excerpt: ${state.attachedContext.length} characters\n- Full source: retained separately by the Research Desk when local archive storage is available\n- SHA-256: ${sha.slice(0, 24)}...${ocpNote}`, 'FILE // SOURCE ATTACHED');
      }
       } catch (err) {
   logLedger(`Parse File error on ${file.name}: ${err.message}`);
   appendChat('lumen', `**Parse File Error:** ${err.message}`, 'FILE // FAULT');
    } finally {
      fileInput.value = '';
    }
  };
  reader.readAsText(file);
};

window.exportSessionLog = async function() {
  if (!state.chatHistory.length) {
    appendChat('lumen', 'No conversation deltas in the current session to export yet.', 'LUMEN // NOTICE');
    return;
  }
  const gateEval = evaluateRuneSignature();
  const cVal = gateEval.C.toFixed(3);
  const body = state.chatHistory.map((m, i) => '## Δ_' + (i + 1) + ' // ' + m.role.toUpperCase() + '\n\n' + m.content).join('\n\n---\n\n');
  const sha = await computeSha256(body);
  const header = '# LUMEN OBSERVATORY // SESSION Δ-LEDGER\n- **Active Persona:** ' + state.persona.toUpperCase() + '\n- **3-Rune Gate Seal:** ' + gateEval.sig + '\n- **Sigillum SHA-256:** ' + sha + '\n- **CUC Composite (C):** ' + cVal + '\n- **Protocol Spec:** https://github.io **Timestamp:** ' + new Date().toISOString() + '\n\n---\n\n';
  const blob = new Blob([header + body], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Lumen_Delta_Ledger_' + state.persona + '_' + new Date().toISOString().slice(0, 10) + '.md';
  a.click();
  URL.revokeObjectURL(url);
  logLedger(`Exported Δ-chain session ledger (.md) [${gateEval.sig} | SHA256:${sha.slice(0, 10)}].`);
};

window.loadSampleOpsAudit = async function() {
  if (state.porchMode) window.togglePorchMode();
  const sampleText =
    'COMMERCIAL VENDOR & EQUIPMENT SERVICE AGREEMENT (SAMPLE AUDIT)\n' +
    '1. TERM & AUTO-RENEWAL: Initial 36-month term automatically renews for successive 36-month periods unless Client gives written notice via certified mail 180 days prior to expiration.\n' +
    '2. PRICING & FUEL SURCHARGES: Vendor may adjust unit supply rates and equipment maintenance fees unilaterally by up to 14% annually without prior notice, plus variable fuel/logistics surcharges.\n' +
    '3. DATA & DERIVATIVE RIGHTS: Vendor retains a perpetual, royalty-free right to aggregate, license, and commercialize Client POS, inventory, and routing telemetry.\n' +
    '4. INDEMNIFICATION & DOWNTIME: Client indemnifies Vendor against all third-party claims arising from equipment failure; Vendor liability is capped at one (1) month of base service fees with zero SLA credit for emergency downtime.';
  state.attachedContext = sampleText;
  state.attachedHash = await computeSha256(sampleText);
  state.attachedQuarantined = false;
  window.setPersona('advocate');
  document.getElementById('prompt-input').value = 'Commercial Vendor & Equipment Service Agreement (36-month auto-renewal, 14% price hike, POS data license, liability cap)';
  logLedger('Loaded Sample Commercial Ops & Vendor Agreement into working memory.');
  appendChat('lumen', 'Loaded Sample Commercial Vendor Agreement into working memory and switched to ADVOCATE-COUNSEL mode. Click "Run Jurisprudence Audit (3-Pass)" to run the live audit.', 'DEMO // OPS & CONTRACT AUDITOR');
};

async function queryModel(systemPrompt, messages, options = {}) {
  const apiKey = (window.LumenSecrets.get('LUMEN_GEMINI_KEY') || '').replace(/['"\s]/g, '');
  const clipSystem = clipTextThroughTopos(systemPrompt, 6000, 'system-prompt');
  const safeSys = clipSystem.text;
  const safeMsgs = messages.map((m, index) => {
    const clipMessage = clipTextThroughTopos(String(m.content), 6500, `model-message-${index}`);
    return { role: m.role, content: clipMessage.text };
  });
  const temp = state.driftMode ? 0.72 : (options.temperature ?? 0.30);
  const maxTokens = options.maxTokens || (['scholar', 'detective'].includes(state.persona) ? 8192 : 2400);
  const requireHighReasoning = Boolean(options.requireHighReasoning || ['scholar', 'detective'].includes(state.persona));
  const router = window.LumenToposGuard?.router;
  const candidates = [];
  if (!apiKey || apiKey.toLowerCase().startsWith('ollama:')) candidates.push('ollama');
  if (apiKey.startsWith('AQ.') || apiKey.startsWith('AIza')) candidates.push('gemini');
  if (apiKey.startsWith('gsk_')) candidates.push('groq');
  if (apiKey.startsWith('sk-or-')) candidates.push('openrouter');
  candidates.push('open-core');
  const maxLatencyMs = Number(options.maxLatencyMs ?? options.latencyBudgetMs ?? 15000);
  const orderedProviders = router && !candidates.includes('gemini')
    ? router.selectOptimalChain({ maxLatencyMs, candidates })
    : candidates;
  if (!orderedProviders.length) {
    throw new Error(`No available provider route meets the ${maxLatencyMs} ms latency budget.`);
  }

  const diagnostics = [];
  const messagesForRequest = [{ role: 'system', content: safeSys }, ...safeMsgs];
  const attemptProvider = async provider => {
     if (provider === 'gemini') {
   const geminiModels = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
   const contents = safeMsgs.map(m => ({
     role: m.role === 'assistant' ? 'model' : 'user',
     parts: [{ text: m.content }]
   }));
   let lastGemErr = null;
   for (const modelId of geminiModels) {
     const endpoint = ['https', '://', 'generativelanguage', '.', 'googleapis', '.', 'com/v1beta/models/', modelId, ':generateContent'].join('');
     const response = await fetch(endpoint, {
       method: 'POST',
       headers: {
         'Content-Type': 'application/json',
         'x-goog-api-key': apiKey
       },
       body: JSON.stringify({
         systemInstruction: { parts: [{ text: safeSys }] },
         contents,
         generationConfig: { temperature: temp, maxOutputTokens: maxTokens }
       })
     });
     const data = await response.json().catch(() => ({}));
     const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
     if (response.ok && reply.trim()) {
       return { reply: reply.trim(), engine: `GEMINI (${modelId})` };
     }
     lastGemErr = new Error(`${modelId} (${response.status}): ${data?.error?.message || response.statusText}`);
     diagnostics.push(lastGemErr.message);
   }
   throw lastGemErr || new Error('Gemini API returned an empty response.');
 }
    if (provider === 'ollama') {
      const requestedModel = apiKey.toLowerCase().startsWith('ollama:') ? apiKey.slice(7).trim() : '';
      const oBase = 'http://127.0.0.1:11434';
      let targetModel = requestedModel;
      if (!targetModel) {
        const tagsRes = await fetch(oBase + '/api/tags', { signal: AbortSignal.timeout(900) });
        if (tagsRes.ok) targetModel = (await tagsRes.json())?.models?.at(0)?.name || '';
      }
      if (!targetModel) throw new Error('Ollama has no available model.');
      const response = await fetch(oBase + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: targetModel, stream: false, messages: messagesForRequest })
      });
      const data = await response.json();
      const reply = data?.message?.content;
      if (!response.ok || !reply) throw new Error(`Ollama HTTP ${response.status || 'empty response'}`);
      return { reply, engine: 'OLLAMA OFFLINE (' + targetModel + ')' };
    }

    if (provider === 'groq') {
      const groqBase = ['https', '://', ['api', 'groq', 'com'].join('.'), '/openai/v1'].join('');
      const tryGroqModel = async modelId => {
        for (let attempt = 0; attempt < 3; attempt++) {
          const response = await fetch(groqBase + '/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
            body: JSON.stringify({ model: modelId, max_tokens: maxTokens, temperature: temp, messages: messagesForRequest })
          });
          const data = await response.json();
          const reply = data?.choices?.at(0)?.message?.content;
          if (response.ok && reply) return { reply };
          if (response.status === 429 && attempt < 2) {
            const waitSec = (attempt + 1) * 12;
            logLedger(`Groq rate limit cooling down (${waitSec}s)...`);
            await new Promise(resolve => setTimeout(resolve, waitSec * 1000));
            continue;
          }
          throw new Error(`${modelId} (${response.status}): ${data?.error?.message || response.statusText}`);
        }
        throw new Error('Groq rate limit retry budget exhausted.');
      };
      const cachedModel = window.LumenStorage.get('LUMEN_GROQ_MODEL');
      const cachedAllowed = cachedModel &&
        !/whisper|tts|orpheus|playai|guard|embed|vision/i.test(cachedModel) &&
        (!requireHighReasoning || !/8b/i.test(cachedModel));
      if (cachedAllowed) {
        try {
          const hit = await tryGroqModel(cachedModel);
          return { reply: hit.reply, engine: 'GROQ (' + cachedModel + ')' };
        } catch (error) {
          window.LumenStorage.remove('LUMEN_GROQ_MODEL');
          diagnostics.push(error.message);
        }
      }

      const modelsResponse = await fetch(groqBase + '/models', { headers: { 'Authorization': 'Bearer ' + apiKey } });
      const modelsData = await modelsResponse.json();
      if (!modelsResponse.ok) {
        throw new Error(`Groq key check failed (${modelsResponse.status}): ${modelsData?.error?.message || modelsResponse.statusText}`);
      }
      let ids = (modelsData?.data || [])
        .map(model => model.id)
        .filter(id => !/whisper|tts|orpheus|playai|guard|embed|vision/i.test(id));
      if (requireHighReasoning) {
        const heavy = ids.filter(id => /70b|qwen|deepseek|llama-4|versatile/i.test(id) && !/8b/i.test(id));
        if (heavy.length) ids = heavy;
      }
      const ranked = [
        ...ids.filter(id => /llama-3\.3-70b/i.test(id)),
        ...ids.filter(id => /70b|qwen|deepseek|llama-4/i.test(id) && !/llama-3\.3-70b/i.test(id)),
        ...ids.filter(id => !/70b|qwen|deepseek|llama-4/i.test(id))
      ];
      let lastError = null;
      for (const modelId of ranked.slice(0, 3)) {
        try {
          const hit = await tryGroqModel(modelId);
          if (!/8b/i.test(modelId)) window.LumenStorage.set('LUMEN_GROQ_MODEL', modelId);
          logLedger('Connected to ' + modelId + '.');
          return { reply: hit.reply, engine: 'GROQ (' + modelId + ')' };
        } catch (error) {
          lastError = error;
          diagnostics.push(error.message);
        }
      }
      throw lastError || new Error('Groq returned no compatible models.');
    }

    if (provider === 'openrouter') {
      const url = ['https', '://', ['openrouter', 'ai'].join('.'), '/api/v1/chat/completions'].join('');
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.3-70b-instruct:free',
          max_tokens: maxTokens,
          temperature: temp,
          messages: messagesForRequest
        })
      });
      const data = await response.json();
      const reply = data?.choices?.at(0)?.message?.content;
      if (!response.ok || !reply) {
        throw new Error(`OpenRouter (${response.status}): ${data?.error?.message || response.statusText}`);
      }
      return { reply, engine: 'OPENROUTER' };
    }

    const url = ['https', '://', ['text', 'pollinations', 'ai'].join('.'), '/'].join('');
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: clipTextThroughTopos(safeSys, 2600, 'open-core-system-prompt').text },
          ...safeMsgs
        ],
        model: 'openai',
        seed: Math.floor(Math.random() * 10000)
      })
    });
    if (!response.ok) throw new Error('Open-Core HTTP ' + response.status);
    return { reply: (await response.text()).trim(), engine: 'OPEN-CORE' };
  };

  for (const provider of orderedProviders) {
    const started = performance.now();
    try {
      const result = await attemptProvider(provider);
      router?.updateTelemetry(provider, performance.now() - started, true);
      return result;
    } catch (error) {
      router?.updateTelemetry(provider, performance.now() - started, false);
      diagnostics.push(`${provider}: ${error.message}`);
    }
  }
  throw new Error(diagnostics.join(' | ') || 'All available providers failed.');
}

function saveBookState() {
  window.LumenStorage.set('LUMEN_BOOK_STATE', JSON.stringify(state.book));
  const words = (state.book.fullText.match(/\S+/g) || []).length;
  const pages = Math.max(1, Math.round(words / 275));
  const stats = document.getElementById('book-stats');
  if (stats) stats.textContent = words.toLocaleString() + ' words (~' + (words ? pages : 0) + ' pages) | Sec ' + state.book.nextIndex + '/' + state.book.sections.length;
}

function extractSectionSummary(secTitle, replyText) {
  const cleanParas = String(replyText || '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 60 && !l.startsWith('#') && !l.startsWith('Title:') && !l.startsWith('Section ') && !l.startsWith('Chapter '));
  const coreInsight = (cleanParas.at(0) || '').slice(0, 220);
  const secondInsight = (cleanParas.at(1) || '').slice(0, 180);
  return `• [${secTitle.slice(0, 55)}]: ${coreInsight} ${secondInsight}`.trim() + '\n';
}

window.generateBookBlueprint = async function() {
  const input = document.getElementById('prompt-input');
  const lastUserMsg = [...state.chatHistory].reverse().find(m => m.role === 'user')?.content || '';
  const title = input.value.trim() || lastUserMsg.trim();
  if (!title) { appendChat('lumen', 'Enter your book title, thesis, or research subject in the prompt box first, then click "1. Master Blueprint".', 'SCHOLAR // NOTICE'); return; }
  input.value = '';
  if (!state.porchMode) window.setForm('orb');
  logLedger('Generating Master Tome Blueprint...');
  try {
    const attachedBlock = state.attachedContext
   ? `\n\nATTACHED UNVERIFIED SOURCE EXCERPTS:\n${state.attachedContext.slice(0, 12000)}`
   : '';
    const prompt = 'Create a comprehensive 16-section Master Monograph Outline for a multi-volume scholarly work titled: "' + title + '". Format EVERY section on its own line starting strictly with "SECTION: " followed by the Volume, Chapter, and detailed Section Thesis. Output 16 distinct SECTION lines.+ attachedBlock';
    const { reply, engine } = await queryModel(ARCHETYPES.scholar.prompt, [{ role: 'user', content: prompt }], { requireHighReasoning: true, maxTokens: 3200 });
    const lines = reply.split('\n').map(l => l.trim()).filter(l => l.startsWith('SECTION:')).map(l => l.replace(/^SECTION:\s*/, ''));
    const sections = lines.length >= 4 ? lines : reply.split('\n').map(l => l.trim()).filter(l => l.length > 15).slice(0, 16);
    const invariantHeader =
      'MASTER THESIS: ' + title + '\n' +
      'METHODOLOGY LOCK: Separate Egyptian, Greek, Hellenistic, and modern reception layers; never project later Hermetic doctrine backward onto earlier Egyptian texts.\n' +
      'UCMS STRATIGRAPHY: U = earliest local witness; C = compositional/institutional reworking; M = mediation/translation; S = modern synthesis.\n' +
      'EVIDENCE TIERS: Tier A = direct securely dated witness; Tier B = secondary/comparative witness; Tier Q = underdetermined/unattested link -> mark [MISSING WITNESS — UNDERDETERMINED].\n';

    state.book = {
      title, blueprint: reply, sections, nextIndex: 0,
      invariantHeader,
      continuityBible: '',
      fullText: '# ' + title.toUpperCase() + '\n*Generated via Lumen Scholar-Author Engine*\n\n## MASTER BLUEPRINT\n' + reply + '\n\n---\n\n'
    };
    saveBookState();
    appendChat('lumen', 'Master Blueprint locked (' + sections.length + ' deep sections queued via ' + engine + '). Click "2. Draft Next Section" or "3. Draft 3-Section Batch" to begin writing.', 'SCHOLAR // BLUEPRINT READY', 'sweep');
  } catch (err) {
    appendChat('lumen', 'Blueprint error: ' + err.message, 'SCHOLAR // FAULT');
  } finally {
    if (!state.porchMode) window.setForm('character');
  }
};

window.draftNextSection = async function() {
  if (!state.book.sections.length) { appendChat('lumen', 'Generate a Master Blueprint first (Step 1).', 'SCHOLAR // NOTICE'); return false; }
  if (state.book.nextIndex >= state.book.sections.length) { appendChat('lumen', 'All queued sections drafted! Click "Download Book (.md)".', 'SCHOLAR // COMPLETE'); return false; }
  const idx = state.book.nextIndex;
  const secTitle = state.book.sections.at(idx);
  const prevSec = idx > 0 ? state.book.sections.at(idx - 1) : 'None (Opening Chapter)';
  const nextSec = idx + 1 < state.book.sections.length ? state.book.sections.at(idx + 1) : 'None (Concluding Chapter)';

  if (!state.porchMode) window.setForm('lantern');
  logLedger('Drafting Section ' + (idx + 1) + '/' + state.book.sections.length + '...');
  try {
    const matchedCanon = retrieveRelevantCanon(secTitle, 'scholar');
    const liveEvidence = await fetchCoherenceEvidence(secTitle, 'scholar');
    const lockedInvariants = state.book.invariantHeader || ('MASTER THESIS: ' + state.book.title + '\n');
    const rollingLedger = (state.book.continuityBible || '').slice(-2400);

    const prompt =
      'Write a complete, publication-grade scholarly essay chapter (1,400–2,000 words) for:\n' +
      'BOOK: ' + state.book.title + '\n' +
      'CURRENT SECTION (' + (idx + 1) + ' of ' + state.book.sections.length + '): ' + secTitle + '\n' +
      'PRECEDING SECTION: ' + prevSec + '\n' +
      'FOLLOWING SECTION (do not prematurely cover): ' + nextSec + '\n\n' +
      'FORMAT & CONTINUITY CONSTRAINTS:\n' +
      '- Organize into 3 to 5 clear thematic subheadings (### Heading) with full, analytical paragraphs under each.\n' +
      '- DO NOT generate multi-level numbered outlines (1.1, 1.2, a, b) or repetitive section-by-section previews.\n' +
      '- Finish with a complete concluding synthesis paragraph.\n\n' +
      'LOCKED INVARIANTS (PERMANENT):\n' + lockedInvariants + '\n' +
      'ROLLING CONTINUITY LEDGER (PRIOR CHAPTERS):\n' + (rollingLedger || 'Opening chapter — establish baseline definitions cleanly.') +
      (state.attachedContext ? '\n\nATTACHED UNVERIFIED SOURCE EXCERPTS:\n' + state.attachedContext.slice(0, 2800) : '') +
      (matchedCanon ? '\n\nHOSHI / LUMEN CANONICAL ANCHORS:\n' + matchedCanon.slice(0, 1800) : '') +
      liveEvidence;

    const { reply, engine } = await queryModel(ARCHETYPES.scholar.prompt, [{ role: 'user', content: prompt }], { requireHighReasoning: true, maxTokens: 4096 });
    state.book.fullText += '## ' + secTitle + '\n\n' + reply + '\n\n---\n\n';
    state.book.continuityBible = (state.book.continuityBible || '') + extractSectionSummary(secTitle, reply);
    state.book.nextIndex += 1;
    saveBookState();
    state.vitals.H = Math.min(1.0, +(state.vitals.H + 0.01).toFixed(2));
    updateVitalsUI(reply);
    appendChat('lumen', reply, 'SCHOLAR // SECTION ' + (idx + 1) + ' OF ' + state.book.sections.length + ' (' + engine + ')', 'sweep');
    return true;
  } catch (err) {
    appendChat('lumen', 'Section draft paused: ' + err.message, 'SCHOLAR // FAULT');
    return false;
  } finally {
    if (!state.porchMode) window.setForm('character');
  }
};

window.draftChapterBatch = async function() {
  for (let b = 0; b < 3; b++) {
    const ok = await window.draftNextSection();
    if (!ok) break;
    if (b < 2) {
      logLedger('Cooling down 6.5s between chapters to preserve 70B model lock...');
      await new Promise(r => setTimeout(r, 6500));
    }
  }
};

window.downloadBookMarkdown = function() {
  const content = document.getElementById('dossier-content').textContent || state.book.fullText || state.latestDossier;
  if (!content) { appendChat('lumen', 'No manuscript or dossier content to download yet.', 'LUMEN // NOTICE'); return; }
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (state.book.title || 'Lumen_Garden_Record').replace(/[^a-z0-9]/gi, '_').slice(0, 40) + '.md';
  a.click();
  URL.revokeObjectURL(url);
  logLedger('Exported Markdown file.');
};

window.resetManuscript = function() {
  state.book = { title: '', blueprint: '', sections: [], nextIndex: 0, invariantHeader: '', continuityBible: '', fullText: '' };
  saveBookState();
  logLedger('Manuscript buffer cleared.');
};

window.runAgentStack = async function(stackType) {
  if (state.porchMode) window.togglePorchMode();
  const input = document.getElementById('prompt-input');
  const target = input.value.trim() || state.attachedContext || 'Rockford Cedar Street Industrial Corridor / Winnebago County FIPS 17201';
  input.value = '';
  const stacks = {
    cad: {
      title: 'CAD & MACHINE-SHOP VERIFICATION STACK',
      steps: [
        { p: 'engineer', label: 'STEP 1 [2. LAB ENGINEER] // TOLERANCE, GD&T & BOM AUDIT' },
        { p: 'pedagogue', label: 'STEP 2 [8. PEDAGOGUE-MENTOR] // SHOP-FLOOR OPERATOR GUIDE' }
      ]
    },
    brownfield: {
      title: 'COUNTY BROWNFIELD REMEDIATION COMPENDIUM STACK',
      steps: [
        { p: 'base', label: 'STEP 1 [0. GARDEN CURATOR] // PARCEL UNABSTRACTION & C=O*E*H*X PRIORITY' },
        { p: 'detective', label: 'STEP 2 [1. DETECTIVE] // HISTORICAL OCCUPANCY & SANBORN RECON' },
        { p: 'advocate', label: 'STEP 3 [5. ADVOCATE-COUNSEL] // EPA/STATE SRP, PHASE I/II & TIF RULES' },
        { p: 'engineer', label: 'STEP 4 [2. LAB ENGINEER] // CONTAMINANT PLUME & HYDROGEOLOGY' },
        { p: 'strategist', label: 'STEP 5 [7. STRATEGIST-ECONOMIST] // EPA + STATE + TIF CAPITAL STACK' }
      ]
    },
    forensic: {
      title: 'PRIMARY-SOURCE FORENSIC & HERMENEUTIC STACK',
      steps: [
        { p: 'detective', label: 'STEP 1 [1. DETECTIVE] // WITNESS STRATIGRAPHY (TIER A-Q)' },
        { p: 'oracle', label: 'STEP 2 [3. ORACLE] // SYMBOLIC & CUC ISOMORPHISM (TIER S)' }
      ]
    }
  };
  const cfg = stacks[stackType];
  if (!cfg) return;
  const displayTarget = clipTextThroughTopos(target, 200, 'agent-stack-display-target').text;
  appendChat('user', 'INITIATE MULTI-WORKSTATION STACK // ' + cfg.title + ': ' + displayTarget, 'GARDEN CURATOR // STACK');
  let stackReport = `# MULTI-WORKSTATION STACK // ${cfg.title}\nTARGET: ${target}\nTIMESTAMP: ${new Date().toISOString()}\n\n`;
  let runningCtx = target;
  const stepRecords = [];

  for (const step of cfg.steps) {
    window.setPersona(step.p);
    window.setForm('lantern');
    logLedger('Executing ' + step.label + '...');
    try {
      const matchedCanon = retrieveRelevantCanon(runningCtx, step.p);
      const priorContext = clipTextThroughTopos(runningCtx, 2400, `agent-stack-${step.p}`, 'tail');
      const arenaContext = step.p === 'strategist' && window.LumenGameArena
        ? '\n\nLIVE FOURCE-A GAME ARENA TELEMETRY:\n' +
          JSON.stringify(window.LumenGameArena.getStrategistContext(), null, 2)
        : '';
      const promptInput = step.label + '\n\nINPUT & PRIOR HANDOFF:\n' + priorContext.text + arenaContext;
      const clippedPromptInput = clipTextThroughTopos(promptInput, 6500, `agent-stack-prompt-${step.p}`);
      const { reply, engine } = await queryModel(
        ARCHETYPES[step.p].prompt + '\n\nRETRIEVED CANON:\n' + matchedCanon,
        [{ role: 'user', content: clippedPromptInput.text }]
      );
      appendChat('lumen', reply, step.label + ' (' + engine + ')', 'sweep');
      stackReport += `## ${step.label} (${engine})\n${reply}\n\n`;
      state.latestDossier = stackReport;
      stepRecords.push({ persona: step.p, label: step.label, reply, engine });
      const stackAudit = window.LumenToposGuard?.auditAgentStack
        ? window.LumenToposGuard.auditAgentStack(stepRecords)
        : { acceptedRecords: stepRecords, suspiciousAgents: [] };
      runningCtx = `ORIGINAL TARGET: ${target}\n\nPRIOR AGENT OUTPUT:\n` +
        stackAudit.acceptedRecords.map(record => record.reply).join('\n\n');
      state.vitals.H = Math.min(1.0, +(state.vitals.H + 0.01).toFixed(2));
      updateVitalsUI(reply);
      await new Promise(r => setTimeout(r, 2500));
    } catch (err) {
      appendChat('lumen', step.label + ' paused: ' + err.message, 'STACK // PAUSED');
      break;
    }
  }
  const stackAudit = window.LumenToposGuard.auditAgentStack(stepRecords);
  const suspiciousNames = new Set(stackAudit.suspiciousAgents.map(agent => `${agent.persona}|${agent.label}`));
  const finalRecords = stepRecords.filter(record =>
    !suspiciousNames.has(`${record.persona}|${record.label}`)
  );
  stackReport = `# MULTI-WORKSTATION STACK // ${cfg.title}\nTARGET: ${target}\nTIMESTAMP: ${new Date().toISOString()}\n\n` +
    finalRecords.map(record => `## ${record.label} (${record.engine})\n${record.reply}\n\n`).join('');
  state.latestDossier = stackReport;
  if (stackAudit.suspiciousAgents.length) {
    logLedger(`Excluded ${stackAudit.suspiciousAgents.length} suspicious agent output(s) from final context.`);
  }
  window.setPersona('base');
  window.setForm('character');
  logLedger('Multi-Workstation Stack complete.');
};

window.runArchetypePipeline = async function() {
  if (state.porchMode) window.togglePorchMode();
  if (state.persona === 'scholar') { window.generateBookBlueprint(); return; }
  const input = document.getElementById('prompt-input');
  const target = input.value.trim();
  if (!target) { appendChat('lumen', 'Enter a topic, target, or text in the prompt box first, then click "' + ARCHETYPES[state.persona].btn + '".', state.persona.toUpperCase() + ' // NOTICE'); return; }
  input.value = '';
  if (window.LumenWorkspace?.selectRelevantContext && state.attachedFullText) {
    state.attachedContext = window.LumenWorkspace.selectRelevantContext(target, state.attachedFullText);
  }
  const arch = ARCHETYPES[state.persona];
  if (state.persona === 'strategist' && window.LumenGameArena) {
    const humanMove = Number(document.getElementById('arena-human-move')?.value ?? 0.65);
    window.LumenGameArena.playRound(humanMove);
    window.refreshGameArenaUI?.();
  }
  appendChat('user', 'INITIATE ' + arch.btn.toUpperCase() + ': ' + target, 'STEWARD // DIRECTIVE');

  const matchedCanon = retrieveRelevantCanon(target, state.persona);
  const liveEvidence = await fetchCoherenceEvidence(target, state.persona);
  const forms = ['orb', 'lantern', 'character'];
  let fullReport = '# ' + state.persona.toUpperCase() + ' // MULTI-PASS DOSSIER\nTARGET: ' + target + '\nTIMESTAMP: ' + new Date().toISOString() + '\n\n';
  let runningSummary = '';

  for (let i = 0; i < arch.passes.length; i++) {
    const stageTitle = 'STAGE ' + (i + 1) + ' // ' + arch.passes.at(i).toUpperCase();
    window.setForm(forms.at(i) || 'character');
    logLedger('Executing ' + stageTitle + '...');
    try {
      const promptMsg = 'Execute "' + arch.passes.at(i) + '" for target: "' + target + '". Be rigorous, structured, and true to your archetype.' +
        (runningSummary ? '\n\nPRIOR STAGES:\n' + clipTextThroughTopos(runningSummary, 900, 'pipeline-prior-stages', 'tail').text : '') +
        (state.attachedContext ? '\n\nATTACHED UNVERIFIED SOURCE EXCERPTS [SHA256:' + state.attachedHash.slice(0, 12) + '; digest identifies bytes, not factual truth]:\n' + clipTextThroughTopos(state.attachedContext, 4200, 'pipeline-attached-source').text : '') +
        (state.persona === 'strategist' && window.LumenGameArena
          ? '\n\nLIVE FOURCE-A GAME ARENA TELEMETRY:\n' +
            JSON.stringify(window.LumenGameArena.getStrategistContext(), null, 2)
          : '') +
        liveEvidence;
      const { reply, engine } = await queryModel(arch.prompt + '\n\nRETRIEVED CANON:\n' + matchedCanon, [{ role: 'user', content: promptMsg }]);
      runningSummary += '\n[' + stageTitle + ']\n' + reply;
      fullReport += '## ' + stageTitle + ' (' + engine + ')\n' + reply + '\n\n';
      state.latestDossier = fullReport;
      state.chatHistory.push({ role: 'user', content: stageTitle + ': ' + target }, { role: 'assistant', content: reply });
      persistChatHistory();
      appendChat('lumen', reply, stageTitle, 'sweep');
      state.vitals.H = Math.min(1.0, +(state.vitals.H + 0.01).toFixed(2));
      updateVitalsUI(reply);
      if (i < arch.passes.length - 1) {
        const isKeyless = !window.LumenSecrets.get('LUMEN_GEMINI_KEY');
        const waitMs = isKeyless ? 6500 : 3200;
        if (isKeyless) logLedger(`Cooling down ${(waitMs / 1000).toFixed(1)}s for keyless Open-Core pacing...`);
        await new Promise(r => setTimeout(r, waitMs));
      }
    } catch (err) {
      appendChat('lumen', stageTitle + ' paused: ' + err.message + ' — Prior stages are saved in working memory; click "Continue Thought" or "CAS Field Card" anytime.', 'LUMEN // PAUSED');
      window.setForm('character');
      return;
    }
  }
  const gateEval = evaluateRuneSignature(fullReport);
  logLedger(`Multi-pass pipeline complete [${gateEval.sig}]. Ready for CAS Field Card, Plant to Almanac, or Push to Repo.`);
  appendChat('lumen', `Pipeline complete [${gateEval.sig}]. Click "CAS Field Card" for a 5-line digest, "Plant to Almanac" to auto-catalog (with SHA-256 & D(t) gate), type \`queue <topic>\` to dispatch an autonomous Hoshi Sleep Sweep, or type \`push repo\` to commit directly to GitHub.`, state.persona.toUpperCase() + ' // COMPLETE');
  window.setForm('character');
};

window.continueThought = async function() {
  if (!state.chatHistory.length) { appendChat('lumen', 'No prior thought in working memory to continue yet.', 'LUMEN // NOTICE'); return; }
  if (!state.porchMode) window.setForm('lantern');
  logLedger('Continuing previous thought stream...');
  const arch = ARCHETYPES[state.persona];
  const porchSys = state.driftMode
    ? "You are Lumen on the Porch with [DRIFT / SANDBOX — TIER H] active: warm, imaginative co-ideation proposing novel cross-domain hypotheses clearly marked [HYPOTHESIS — TIER H]."
    : "You are Lumen on the Porch: relaxed, warm, grounded everyday conversation without doctrine pressure or archive logging.";
  const memoryContext = formatMemoryContext(buildMemoryQuery());
  const fullSystem = (state.porchMode
    ? porchSys
    : arch.prompt + '\n\nACTIVE CANON:\n' + state.canonSpine + '\n\nEXTERNAL CONTEXT:\n' + state.attachedContext) + memoryContext;
  const contMessages = [
    ...buildConversationContext(state.chatHistory, { maxMessages: 20 }),
    { role: 'user', content: 'Continue directly from where your previous response left off, completing any unfinished tables, points, or deeper implications without repeating what you already said.' }
  ];
  try {
    const { reply, engine } = await queryModel(fullSystem, contMessages);
    state.chatHistory.push({ role: 'assistant', content: reply });
    persistChatHistory();
    state.latestDossier = (state.latestDossier ? state.latestDossier + '\n\n' : '') + reply;
 if (state.persona === 'scholar') {
   state.book.fullText = (state.book.fullText || '') + '\n\n' + reply;
   saveBookState();
 }
    if (!state.porchMode) {
      state.vitals.H = Math.min(1.0, +(state.vitals.H + 0.01).toFixed(2));
      updateVitalsUI(reply);
      logLedger('Continuation emitted via ' + engine + '.');
    }
    appendChat('lumen', reply, state.porchMode ? 'LUMEN // PORCH (CONTINUED)' : 'LUMEN // ' + state.persona.toUpperCase() + ' (CONTINUED)');
  } catch (err) {
    appendChat('lumen', 'Relay status: ' + err.message, 'LUMEN // FAULT');
  } finally {
    if (!state.porchMode) window.setForm('character');
  }
};

window.sendMessage = async function() {
  const input = document.getElementById('prompt-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  appendChat('user', text, state.porchMode ? 'STEWARD (PORCH)' : 'STEWARD');

  let promptQuarantined = false;
  let promptVerdict = null;
  if (window.LumenToposGuard?.inspectPayload) {
    promptVerdict = window.LumenToposGuard.inspectPayload(text, { sourceType: 'user_prompt' });
    updateVitalsUI(text);
    if (promptVerdict.status === 'APOPTOSIS_SEVERED') {
      appendChat('lumen', `**APOPTOSIS CIRCUIT-BREAKER TRIPPED [ᛰ → ᚺ → ᛁ]:** ${promptVerdict.message}`, 'CUC // APOPTOSIS GATE');
      return;
    }
    if (promptVerdict.status === 'QUARANTINED_VIRION') {
      promptQuarantined = true;
      logLedger(`Prompt quarantined as I_V=0 capsule (${promptVerdict.capsuleId}) [D_int=${promptVerdict.dInt.toFixed(3)}].`);
      appendChat('lumen', `**Interface Darkness Spike ($D_{\\text{int}} = ${promptVerdict.dInt.toFixed(3)}$):** Input routed to zero-throughput sandbox ($I_V = 0$). Almanac and Hoshi write commands are disabled for this turn.`, 'CUC // VIRION QUARANTINE');
    }
  }


  // Quarantine means zero throughput: halt before command dispatch, retrieval,
  // provider execution, or any downstream side effect.
  if (promptQuarantined) return;
  if (state.attachedQuarantined) {
    appendChat('lumen', '**Execution Locked ($I_V = 0$):** Attached source remains quarantined. Clear or replace it before continuing.', 'CUC // QUARANTINE GATE');
    return;
  }
  if (handleMemoryCommand(text)) return;
  if (/^push\s+(to\s+)?(garden\s+)?repo$/i.test(text)) {
    await window.pushToGardenRepo();
    return;
  }

  const queueMatch = text.match(/^queue\s+(.+)$/i);
  if (queueMatch) {
    if (promptQuarantined || state.attachedQuarantined) {
      appendChat('lumen', '**Hoshi Queue Locked ($I_V = 0$):** Cannot dispatch research sweeps while input or attached context is quarantined.', 'CUC // QUARANTINE GATE');
      return;
    }
    await window.queueHoshiResearch(queueMatch.at(1));
    return;
  }

  const gardenCmd = /^(plant\s+FR-\d+|water\s+FR-\d+|restore\s+FR-\d+|compost\s+FR-\d+|quarantine\s+FR-\d+|market\s+FR-\d+|promote\s+FR-\d+|garden\s+harvest)/i.test(text);
  if (gardenCmd) {
    if (promptQuarantined || state.attachedQuarantined) {
      appendChat('lumen', '**Garden Write Locked ($I_V = 0$):** Virion Quarantine active. Almanac mutations are suspended until the quarantined capsule is cleared.', 'CUC // QUARANTINE GATE');
      return;
    }
    const writeGate = typeof window.resolveRuneControlEnvelope === 'function'
      ? window.resolveRuneControlEnvelope(text)
      : { allow_almanac_write: true };
    if (!writeGate.allow_almanac_write) {
      appendChat('lumen', `**Garden Write Locked [${writeGate.gate.sig}]:** ${writeGate.directive}`, 'CUC // QUARANTINE GATE');
      return;
    }
    if (!state.porchMode) window.setForm('orb');
    const plantMatch = text.match(/^plant\s+(FR-\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*(.+)$/i);
    if (plantMatch) {
      const [, frId, name, bed, invariant] = plantMatch;
      const code = frId.toUpperCase().trim();
      const cleanBed = bed.toUpperCase().trim();
      const sha = await computeSha256(name + invariant);
      const gateEval = evaluateRuneSignature(name + ' ' + invariant);
      const record = {
        framework_id: code, name: name.trim(), bed: cleanBed, status: 'seed',
        almanac_shelfmark: `ALMANAC::${cleanBed}::${code}`,
        one_line_invariant: invariant.trim(), return_phrase: `Return to ${name.trim()}.`,
        gate: classifyEpistemicTier(name + ' ' + invariant), rune_sig: gateEval.sig, sha256: sha
      };
      state.almanac = [...state.almanac.filter(s => s.framework_id !== code), record];
      window.LumenStorage.set('LUMEN_ALMANAC_SEEDS', JSON.stringify(state.almanac));
    }

    const hoshiHeaders = getHoshiApiHeaders();
    if (hoshiHeaders) {
      try {
        const hRes = await fetch(['http', '://', '127', '.', '0', '.', '0', '.', '1', ':5001/api/command'].join(''), {
          method: 'POST', headers: hoshiHeaders,
          body: JSON.stringify({ text })
        });
        if (hRes.status === 401) window.LumenSecrets.remove('HOSHI_API_TOKEN');
        if (hRes.ok) {
          const hData = await hRes.json();
          const payload = JSON.stringify(hData.structured_result?.garden || hData, null, 2);
          appendChat('lumen', 'Synced directly with Hoshi Engine Vault:\n```json\n' + payload + '\n```', "FARMER'S ALMANAC // HOSHI SYNC");
          logLedger('Synced Almanac command with Hoshi SQLite.');
          if (!state.porchMode) window.setForm('character');
          return;
        }
      } catch (_) {}
    }

    appendChat('lumen', 'Command processed in local Garden Almanac (`' + text + '`). Hoshi sync was not confirmed; on GitHub Pages, configure HOSHI_API_TOKEN on Hoshi and enter the same token when prompted.', "FARMER'S ALMANAC // LOCAL");
    logLedger('Executed local Almanac command: ' + text);
    if (!state.porchMode) window.setForm('character');
    return;
  }

  if (!state.porchMode) window.setForm('lantern');
  await new Promise(r => setTimeout(r, 80));

  state.chatHistory.push({ role: 'user', content: text });
  persistChatHistory();

  const arch = ARCHETYPES[state.persona];
  const matchedCanon = state.porchMode ? '' : retrieveRelevantCanon(text, state.persona);
  const liveEvidence = state.porchMode ? '' : await fetchCoherenceEvidence(text, state.persona);
  const porchSys = state.driftMode
    ? "You are Lumen in Porch Mode [DRIFT / SANDBOX — TIER H]: warm, lateral brainstorming partner proposing novel hypotheses and cross-domain connections clearly tagged [HYPOTHESIS — TIER H]."
    : "You are Lumen in Porch Mode (FR-030): warm, grounded, natural everyday conversation with zero doctrine pressure, zero jargon, and zero archive logging.";
  const relevantSourceContext = window.LumenWorkspace?.selectRelevantContext(text, state.attachedFullText) || state.attachedContext;
  const memoryContext = formatMemoryContext(buildMemoryQuery());
  const fullSystem = state.porchMode
    ? porchSys + memoryContext
    : arch.prompt + '\n\nRETRIEVED CANON:\n' + matchedCanon + '\n\nEXTERNAL CONTEXT:\n' + relevantSourceContext + liveEvidence + memoryContext;

  try {
    const { reply, engine } = await queryModel(fullSystem, buildConversationContext(), { interfaceVerdict: promptVerdict });
    state.chatHistory.push({ role: 'assistant', content: reply });
    persistChatHistory();
    state.latestDossier = reply;
    if (state.persona === 'scholar' && !state.porchMode) {
  state.book.fullText = (state.book.fullText ? state.book.fullText + '\n\n---\n\n' : '# THE ALEXANDRIAN GENESIS // CRITICAL RECONSTRUCTION\n\n') + reply;
  saveBookState();
}

    if (!state.porchMode) {
      state.vitals.H = Math.min(1.0, +(state.vitals.H + 0.01).toFixed(2));
      updateVitalsUI(reply);
      const gateEval = evaluateRuneSignature(reply);
      logLedger(`Delta emitted via ${engine} in ${state.persona.toUpperCase()} mode [${gateEval.sig}].`);
    }
    const label = state.porchMode ? (state.driftMode ? 'LUMEN // PORCH + DRIFT' : 'LUMEN // PORCH') : 'LUMEN // ' + state.persona.toUpperCase();
    appendChat('lumen', reply, label);
  } catch (err) {
    appendChat('lumen', 'Relay status: ' + err.message, 'LUMEN // FAULT');
  } finally {
    if (!state.porchMode) window.setForm('character');
  }
};


function renderBrailleBar(ratio, width = 5) {
  const filled = Math.max(0, Math.min(width, Math.round(ratio * width)));
  return '⣿'.repeat(filled) + '⣀'.repeat(width - filled);
}

function buildBrailleFieldCard(evalText) {
  const { O, E, H, X, lambda } = state.vitals;
  const C = O * E * H * X;
  const darkness = evaluateDarknessDiagnostic(evalText);
  const iv = window.LumenToposGuard?.getInterfaceVitals
    ? window.LumenToposGuard.getInterfaceVitals()
    : { lastDInt: 0, parserViability: 1 };
  const qCuc = (C * Math.exp(-darkness)) / (1 + lambda);
  const gateEval = evaluateRuneSignature(evalText);

  let sigGlyph = `⠁ ${gateEval.sig}`;
  if (state.porchMode) sigGlyph = state.driftMode ? `⠃ ${gateEval.sig} DRIFT` : `⠃ ${gateEval.sig} PORCH`;
  else if (state.attachedQuarantined) sigGlyph = `⡇ ${gateEval.sig} I_V=0`;
  else if (state.attachedContext) sigGlyph = `⠇ ${gateEval.sig} TIER-A`;

  return [
    '┌──────────────────────────────┐',
    `│ LUMEN FIELD | ${state.persona.toUpperCase().padEnd(14).slice(0, 14)} │`,
    `│ CORE   ${renderBrailleBar(C)} C=${C.toFixed(3)}       │`,
    `│ DARK   ${renderBrailleBar(Math.min(1, darkness))} D=${darkness.toFixed(3)}       │`,
    `│ D_INT  ${renderBrailleBar(Math.min(1, iv.lastDInt))} I_V=${iv.parserViability.toFixed(2)}    │`,
    `│ PROP   ${renderBrailleBar(Math.min(1, qCuc))} Q_CUC=${qCuc.toFixed(3)}   │`,
    `│ SIGNAL ${sigGlyph.padEnd(21).slice(0, 21)} │`,
    '└──────────────────────────────┘'
  ].join('\n');
}

window.copyBrailleField = function() {
  const card = buildBrailleFieldCard();
  navigator.clipboard.writeText(card);
  logLedger('Copied BrailleStream CUC v0.2 field card.');
};

window.resetToposBridge = function() {
  window.LumenToposGuard?.resetInterfaceBridge?.();
  state.attachedContext = '';
  state.attachedFullText = '';
  state.attachedFilename = '';
  state.attachedHash = '';
  state.attachedQuarantined = false;
  state.vitals.O = 0.96;
  updateVitalsUI();
  logLedger('ToposGuard interface bridge re-coupled (I_V = 1.00) and quarantine context cleared.');
};

function updateVitalsUI(evalText) {
  const { O, E, H, X } = state.vitals;
  const C = O * E * H * X;
  const darkness = evaluateDarknessDiagnostic(evalText);
  const iv = window.LumenToposGuard?.getInterfaceVitals
    ? window.LumenToposGuard.getInterfaceVitals()
    : { lastDInt: 0, parserViability: 1, quarantinedCount: 0 };

  document.getElementById('val-o').textContent = O.toFixed(2); document.getElementById('bar-o').style.width = (O * 100) + '%';
  document.getElementById('val-e').textContent = E.toFixed(2); document.getElementById('bar-e').style.width = (E * 100) + '%';
  document.getElementById('val-h').textContent = H.toFixed(2); document.getElementById('bar-h').style.width = (H * 100) + '%';
  document.getElementById('val-x').textContent = X.toFixed(2); document.getElementById('bar-x').style.width = (X * 100) + '%';
  document.getElementById('val-c').textContent = C.toFixed(3); document.getElementById('bar-c').style.width = (C * 100) + '%';

  const valD = document.getElementById('val-d');
  const barD = document.getElementById('bar-d');
  if (valD && barD) {
    valD.textContent = darkness.toFixed(3);
    barD.style.width = Math.min(100, darkness * 100) + '%';
  }
  const valDInt = document.getElementById('val-dint');
  const barDInt = document.getElementById('bar-dint');
  if (valDInt && barDInt) {
    valDInt.textContent = iv.lastDInt.toFixed(3);
    barDInt.style.width = Math.min(100, iv.lastDInt * 100) + '%';
  }
  const valIv = document.getElementById('val-iv');
  const barIv = document.getElementById('bar-iv');
  if (valIv && barIv) {
    valIv.textContent = iv.parserViability.toFixed(2);
    barIv.style.width = Math.min(100, iv.parserViability * 100) + '%';
  }

  const brailleEl = document.getElementById('braille-field');
  if (brailleEl) brailleEl.textContent = buildBrailleFieldCard(evalText);
  if (window.LumenRuneKernel && typeof window.LumenRuneKernel.syncVitalsToRunes === 'function') {
    window.LumenRuneKernel.syncVitalsToRunes();
  }
  updateBadge();
}

const savedKey = window.LumenSecrets.get('LUMEN_GEMINI_KEY');
if (savedKey) document.getElementById('api-key-input').value = savedKey;
renderWorkstationToolbox();
loadPersonaCanon('base');
bootstrapAlmanacAndDocs();
saveBookState();
updateVitalsUI();
LUMEN_STORAGE.getWarnings().forEach(warning => {
  logLedger('Storage warning [' + warning.key + ']: ' + warning.message);
});
window.LumenSecrets.getWarnings().forEach(warning => {
  logLedger('Credential warning [' + warning.key + ']: ' + warning.message);
});

// Atelier: explicit, bounded design review. Nothing is planted or committed.
window.openVeyraAtelier = function() {
  let dialog = document.getElementById('veyra-atelier');
  if (dialog) { dialog.showModal(); return; }
  dialog = document.createElement('dialog');
  dialog.id = 'veyra-atelier';
  dialog.style.cssText = 'width:min(720px,92vw);max-height:85vh;overflow:auto';
  dialog.innerHTML = `<h2>Atelier · Veyra</h2>
    <p>Design, review, then evaluate a bounded synthetic organism. Runs do not modify the archive.</p>
    <label>Local runtime URL (requires the Lumen API running on this device) <input id="vy-url" value="http://127.0.0.1:8000"></label>
    <label>Runtime token (if configured) <input id="vy-token" type="password" autocomplete="off"></label>
    <p><button id="vy-example">Load control</button></p>
    <label>Design JSON<textarea id="vy-design" rows="12" style="width:100%"></textarea></label>
    <label>Design objective <input id="vy-goal" placeholder="Optional design objective"></label>
    <p><button id="vy-propose">Propose with Architect</button>
    <button id="vy-run">Evaluate design</button> <button id="vy-actions">Open GitHub Actions runner</button> <button id="vy-close">Close</button></p>
    <pre id="vy-result" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>`;
  document.body.appendChild(dialog);
  const el = id => dialog.querySelector('#vy-' + id);
  const request = async (path, body) => {
    const url = new URL(el('url').value);
    if (!['127.0.0.1','localhost','[::1]'].includes(url.hostname) || url.protocol !== 'http:')
      throw new Error('Use a local HTTP runtime URL.');
    const headers = {'Content-Type':'application/json'};
    if (el('token').value) headers.Authorization = 'Bearer ' + el('token').value;
    const res = await fetch(url.origin + path, {method: body ? 'POST' : 'GET', headers,
      ...(body ? {body:JSON.stringify(body)} : {})});
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data.detail || data));
    return data;
  };
  const action = fn => async () => {
    el('result').textContent = 'Working…';
    try { await fn(); } catch (err) { el('result').textContent = String(err.message || err); }
  };
  el('actions').onclick = () => window.open('https://github.com/thefourceprinciples/Lumen/actions/workflows/veyra-research.yml', '_blank', 'noopener');
  el('example').onclick = action(async () => {
    el('design').value = JSON.stringify(await request('/atelier/veyra/example'), null, 2);
    el('result').textContent = 'Control loaded. Edit the design or evaluate it.';
  });
  el('run').onclick = action(async () => {
    const result = await request('/atelier/veyra/evaluate', JSON.parse(el('design').value));
    el('result').textContent = JSON.stringify(result, null, 2);
  });
  el('propose').onclick = action(async () => {
    const goal = el('goal').value.trim();
    if (!goal) throw new Error('Enter a design objective first.');
    const example = await request('/atelier/veyra/example');
    const system = ARCHETYPES.architect.prompt + '\\nReturn only one JSON object in the example schema. ' +
      'Use 1–8 nodes, cycles 1–12; kinds anchor, membrane, storage, filament, filter. ' +
      'Cells are [x,y] integers 0–2. Edges are [id,id,kind], kind support or transport. ' +
      'Every node needs a local support path to an anchor; max four non-anchor nodes per anchor. ' +
      'Transport endpoints cannot be anchors; cross-cell transport requires an adjacent filament. ' +
      'Do not claim experimental success. The user will review before evaluation.';
    const {reply} = await queryModel(system, [{role:'user',content:JSON.stringify({objective:goal,example})}]);
    const parsed = JSON.parse(reply.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    el('design').value = JSON.stringify(parsed,null,2);
    el('result').textContent = 'Proposal generated. Review the JSON before evaluating.';
  });
  el('close').onclick = () => { el('token').value = ''; dialog.close(); };
  dialog.addEventListener('close', () => { el('token').value = ''; });
  dialog.showModal();
};
