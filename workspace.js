/* Lumen Research Desk — a simple front door over the existing workstations.
   Investigation records are stored in this browser's IndexedDB, not represented
   as a shared/cloud archive. The full source is retained separately from the
   bounded working excerpt sent to the model. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = window.LUMEN_STATE;
  if (!state || !document.querySelector('main')) return;

  const STORE_PREFIX = 'INVESTIGATION_';
  const MAX_SOURCE_BYTES = 120_000_000;
  const ALLOWED_ROLES = new Set(['base', 'detective', 'engineer', 'oracle', 'apothecary', 'advocate', 'architect', 'strategist', 'pedagogue', 'scholar']);
  let activeId = null;
  let activeSource = null;
  let saveTimer = null;
  let isRestoring = false;

  const makeId = () => (window.crypto?.randomUUID?.() || ('inv-' + Date.now() + '-' + Math.random().toString(16).slice(2)));
  const digest = async (value) => {
    const text = String(value ?? '');
    if (window.crypto?.subtle) {
      try {
        const bytes = new TextEncoder().encode(text);
        const hash = await window.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
      } catch (error) {
        if (typeof window.LumenSHA256Fallback !== 'function') throw error;
      }
    }
    if (typeof window.LumenSHA256Fallback === 'function') return window.LumenSHA256Fallback(text);
    throw new Error('SHA-256 is unavailable: neither Web Crypto nor the local fallback is available.');
  };
  const setStatus = (message, kind = 'info') => {
    const el = $('lumen-save-status');
    if (!el) return;
    el.textContent = message;
    el.dataset.kind = kind;
  };
  const archiveDB = () => window.LumenArchiveDB;
  const getRecords = async () => {
    if (!archiveDB()?.getAllRecords) throw new Error('The local archive is unavailable. Refresh Lumen and try again.');
    return await archiveDB().getAllRecords();
  };
  const putRecord = async (id, kind, data) => {
    if (!archiveDB()?.putRecord) throw new Error('The local archive is unavailable. Refresh Lumen and try again.');
    const ok = await archiveDB().putRecord(id, kind, data);
    if (!ok) throw new Error('The browser could not write to its local archive. Check available storage.');
  };

  function chunksFor(text) {
    const source = String(text || '');
    const size = 1400;
    const chunks = [];
    for (let i = 0; i < source.length; i += size) {
      chunks.push({ start: i, text: source.slice(i, i + size) });
    }
    return chunks;
  }

  function selectRelevantContext(question, fullText) {
    if (state.attachedQuarantined) return 'The attached source is quarantined and is not available as model context until reviewed or replaced.';
    if (!fullText) return state.attachedContext || '';
    const queryTerms = [...new Set(String(question || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [])];
    const chunks = chunksFor(fullText);
    const ranked = chunks.map(chunk => {
      const lower = chunk.text.toLowerCase();
      const score = queryTerms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
      return { ...chunk, score };
    });
    ranked.sort((a, b) => b.score - a.score || a.start - b.start);
    const chosen = ranked.slice(0, 3).sort((a, b) => a.start - b.start);
    const selected = chosen.map((chunk, index) =>
      '[SOURCE EXCERPT ' + (index + 1) + ' | character ' + chunk.start + ']\n' + chunk.text
    ).join('\n\n---\n\n');
    return ('FULL SOURCE RETAINED IN LOCAL ARCHIVE. The following are relevant excerpts, not the complete document.\n\n' + selected).slice(0, 7600);
  }

  window.LumenWorkspace = { selectRelevantContext };

  function isPlainRecord(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }

  function isValidDateString(value) {
    return typeof value === 'string' && value.length <= 48 && Number.isFinite(Date.parse(value));
  }

  function validateCheckpointRecord(input) {
    if (!isPlainRecord(input)) return { ok: false, error: 'Checkpoint must be a JSON object.' };
    if (typeof input.id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(input.id)) {
      return { ok: false, error: 'Checkpoint identifier is invalid.' };
    }
    const title = input.title === undefined ? 'Untitled investigation' : input.title;
    const question = input.question === undefined ? '' : input.question;
    const role = input.role === undefined ? 'base' : input.role;
    const updatedAt = input.updatedAt === undefined ? new Date().toISOString() : input.updatedAt;
    if (typeof title !== 'string' || title.length > 160) return { ok: false, error: 'Investigation title is invalid or too long.' };
    if (typeof question !== 'string' || question.length > 10000) return { ok: false, error: 'Investigation question is invalid or too long.' };
    if (typeof role !== 'string' || !ALLOWED_ROLES.has(role)) return { ok: false, error: 'Checkpoint archetype is not recognized.' };
    if (!isValidDateString(updatedAt)) return { ok: false, error: 'Checkpoint timestamp is invalid.' };

    const sourceId = input.sourceId ?? null;
    const sourceSha256 = input.sourceSha256 ?? null;
    const sourceName = input.sourceName ?? null;
    if (sourceId !== null && (typeof sourceId !== 'string' || !/^SOURCE_[a-f0-9]{64}$/i.test(sourceId))) {
      return { ok: false, error: 'Checkpoint source identifier is invalid.' };
    }
    if (sourceSha256 !== null && (typeof sourceSha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sourceSha256))) {
      return { ok: false, error: 'Checkpoint source digest is invalid.' };
    }
    if (Boolean(sourceId) !== Boolean(sourceSha256)) {
      return { ok: false, error: 'Checkpoint source identifier and digest must be supplied together.' };
    }
    if (sourceId && sourceId !== 'SOURCE_' + sourceSha256.toLowerCase()) {
      return { ok: false, error: 'Checkpoint source identifier and digest do not match.' };
    }
    if (sourceName !== null && (typeof sourceName !== 'string' || sourceName.length > 255)) {
      return { ok: false, error: 'Checkpoint source name is invalid.' };
    }
    if (input.sourceQuarantined !== undefined && typeof input.sourceQuarantined !== 'boolean') {
      return { ok: false, error: 'Checkpoint source review state is invalid.' };
    }

    const conversation = input.conversation ?? [];
    const chatHistory = input.chatHistory ?? [];
    const events = input.events ?? [];
    if (!Array.isArray(conversation) || conversation.length > 2000) return { ok: false, error: 'Checkpoint conversation is invalid or too large.' };
    for (const message of conversation) {
      if (!isPlainRecord(message) || !['user', 'assistant'].includes(message.role) ||
          typeof message.text !== 'string' || message.text.length > 2_000_000 ||
          (message.meta !== undefined && (typeof message.meta !== 'string' || message.meta.length > 500))) {
        return { ok: false, error: 'Checkpoint contains an invalid conversation message.' };
      }
    }
    if (!Array.isArray(chatHistory) || chatHistory.length > 4) return { ok: false, error: 'Checkpoint model history is invalid or too large.' };
    for (const message of chatHistory) {
      if (!isPlainRecord(message) || !['user', 'assistant'].includes(message.role) ||
          typeof message.content !== 'string' || message.content.length > 200_000) {
        return { ok: false, error: 'Checkpoint contains an invalid model-history message.' };
      }
    }
    if (!Array.isArray(events) || events.length > 80) return { ok: false, error: 'Checkpoint event history is invalid or too large.' };
    for (const event of events) {
      if (!isPlainRecord(event) ||
          (event.at !== undefined && !isValidDateString(event.at)) ||
          (event.event !== undefined && (typeof event.event !== 'string' || event.event.length > 200)) ||
          (event.latestResponse !== undefined && (typeof event.latestResponse !== 'string' || event.latestResponse.length > 500_000))) {
        return { ok: false, error: 'Checkpoint contains an invalid event record.' };
      }
    }
    if (input.status !== undefined && input.status !== 'LOCAL_CHECKPOINT') {
      return { ok: false, error: 'Checkpoint status is not supported.' };
    }

    return {
      ok: true,
      value: {
        ...input,
        id: input.id,
        title,
        question,
        role,
        updatedAt,
        sourceId,
        sourceSha256,
        sourceName,
        sourceQuarantined: Boolean(input.sourceQuarantined),
        conversation,
        chatHistory,
        events,
        status: 'LOCAL_CHECKPOINT'
      }
    };
  }

  function validateBackupSource(input, checkpoint) {
    if (input === null || input === undefined) return { ok: true, value: null };
    if (!isPlainRecord(input)) return { ok: false, error: 'Backup source must be a JSON object.' };
    if (typeof input.name !== 'string' || !input.name.length || input.name.length > 255) {
      return { ok: false, error: 'Backup source filename is invalid.' };
    }
    if (typeof input.text !== 'string' || input.text.length > MAX_SOURCE_BYTES) {
      return { ok: false, error: 'Backup source text is invalid or exceeds the browser archive limit.' };
    }
    if (!Number.isSafeInteger(input.size) || input.size < 0 || input.size > MAX_SOURCE_BYTES) {
      return { ok: false, error: 'Backup source byte size is invalid or exceeds the browser archive limit.' };
    }
    if (typeof input.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(input.sha256) ||
        input.id !== 'SOURCE_' + input.sha256.toLowerCase()) {
      return { ok: false, error: 'Backup source identity is invalid.' };
    }
    if (checkpoint.sourceId !== input.id || checkpoint.sourceSha256?.toLowerCase() !== input.sha256.toLowerCase()) {
      return { ok: false, error: 'Backup source does not match the checkpoint source reference.' };
    }
    if (input.importedAt !== undefined && !isValidDateString(input.importedAt)) {
      return { ok: false, error: 'Backup source timestamp is invalid.' };
    }
    return {
      ok: true,
      value: {
        ...input,
        id: input.id,
        name: input.name,
        size: input.size,
        sha256: input.sha256.toLowerCase(),
        text: input.text,
        sanitizedText: '',
        sanitizedSha256: '',
        quarantined: true,
        provenance_class: 'SYNTHESIS_DERIVED',
        evidence_status: 'REVIEW_REQUIRED'
      }
    };
  }

  function buildWorkspace() {
    const main = document.querySelector('main');
    const right = main.querySelector('.panel-right');
    const legacyChat = right.querySelector('#chat-log');
    const legacyPrompt = right.querySelector('#prompt-input');
    const legacyFile = right.querySelector('#file-input');
    const legacyToolStrip = right.querySelector('.tool-strip');
    const legacyStackBar = right.querySelector('#curator-stack-bar');
    const legacyScholarBar = right.querySelector('#scholar-controls');

    const workspace = document.createElement('section');
    workspace.id = 'lumen-research-desk';
    workspace.innerHTML = `
      <div class="desk-heading">
        <div>
          <p class="desk-eyebrow">LIVING KNOWLEDGE INSTITUTE · STEWARDSHIP</p>
          <h3>Steward Console</h3>
          <p class="desk-intro">One place to define work, invoke Lumen, inspect outputs, and preserve a recoverable checkpoint.</p>
        </div>
        <div class="desk-mode">
          <span>ACTIVE WORKER</span>
          <strong id="lumen-mode-label">Research Steward · Garden Curator</strong>
        </div>
      </div>
      <div class="desk-fields">
        <label>WORK ITEM
          <input id="lumen-investigation-title" type="text" maxlength="160" placeholder="Name this task or investigation">
        </label>
        <label>REQUEST / NEXT STEP
          <textarea id="lumen-investigation-question" rows="3" placeholder="Describe what you want Lumen to do. Include constraints and expected outputs."></textarea>
        </label>
      </div>
      <div class="desk-controls">
        <div class="desk-actions">
          <button type="button" id="lumen-import-source">Import source</button>
          <button type="button" id="lumen-search-archive">Search knowledge</button>
          <button type="button" id="lumen-open-cad">CAD Workbench</button>
          <button type="button" class="desk-primary" id="lumen-ask">Run task</button>
          <button type="button" id="lumen-save">Checkpoint</button>
          <button type="button" id="lumen-new">New task</button>
          <button type="button" id="lumen-backup">Export backup</button>
        </div>
      </div>
      <details class="desk-advanced-tools">
        <summary>Specialized tools &amp; manuscript controls</summary>
        <div id="lumen-advanced-tools"></div>
      </details>
      <div class="desk-status-row">
        <div class="desk-source"><span>SOURCE</span><strong id="lumen-source-label">No source imported</strong><small id="lumen-source-note">Text, Markdown, JSON or CSV.</small></div>
        <div class="desk-save"><span>CHECKPOINT</span><strong id="lumen-save-status" data-kind="info">Not checkpointed</strong><small id="lumen-storage-note">Stored in this browser until exported.</small></div>
        <label class="desk-load">REOPEN WORK
          <select id="lumen-investigation-list"><option value="">No saved investigations</option></select>
        </label>
      </div>
      <section class="desk-output">
        <div class="desk-output-heading">
          <strong>WORK OUTPUT &amp; CONVERSATION</strong>
          <span>Proposals remain unapproved until reviewed.</span>
        </div>
        <div id="lumen-desk-output"></div>
      </section>
    `;

    right.replaceChildren(workspace);
    const outputMount = $('lumen-desk-output');
    if (legacyChat) outputMount.appendChild(legacyChat);
    const advancedTools = $('lumen-advanced-tools');
    if (legacyToolStrip) {
      legacyToolStrip.querySelector('#btn-pipeline')?.remove();
      legacyToolStrip.querySelector('#btn-parse-file')?.remove();
      advancedTools.appendChild(legacyToolStrip);
    }
    if (legacyStackBar) advancedTools.appendChild(legacyStackBar);
    if (legacyScholarBar) advancedTools.appendChild(legacyScholarBar);
    if (legacyPrompt) {
      legacyPrompt.hidden = true;
      legacyPrompt.setAttribute('aria-hidden', 'true');
      legacyPrompt.tabIndex = -1;
      legacyPrompt.style.display = 'none';
      workspace.appendChild(legacyPrompt);
    }
    if (legacyFile) workspace.appendChild(legacyFile);
    const roleControl = $('persona-select');
    const updateModeLabel = () => {
      const selected = roleControl?.selectedOptions?.[0]?.textContent?.trim();
      $('lumen-mode-label').textContent = selected || 'Garden Curator · Steward';
    };
    roleControl?.addEventListener('change', updateModeLabel);
    updateModeLabel();
    const title = right?.querySelector('h2');
    if (title) title.textContent = 'Lumen conversation';

    $('lumen-open-cad').addEventListener('click', () => {
      if (typeof window.openCadWorkbench === 'function') window.openCadWorkbench();
      else setStatus('CAD Workbench is not available in this build.', 'error');
    });
    $('lumen-import-source').addEventListener('click', () => {
      const input = $('file-input');
      if (input) { input.value = ''; input.click(); }
    });
    $('lumen-ask').addEventListener('click', async () => {
      const question = $('lumen-investigation-question').value.trim();
      if (!question) {
        setStatus('Add a research question before asking Lumen.', 'warning');
        $('lumen-investigation-question').focus();
        return;
      }
      const titleText = $('lumen-investigation-title').value.trim();
      if (!titleText) $('lumen-investigation-title').value = question.slice(0, 90);
      const prompt = 'Work on the active investigation: ' + ($('lumen-investigation-title').value.trim() || 'Untitled investigation') +
        '\nResearch question / requested next step: ' + question +
        '\n\nUse the attached source excerpts where relevant. Distinguish sourced facts, model interpretation, hypotheses, and unknowns. Do not claim that an experiment, verification, archive write, or external action occurred unless it actually did. Keep this response bounded to the requested next step.';
      state.attachedContext = selectRelevantContext(question, state.attachedFullText);
      $('prompt-input').value = prompt;
      if (typeof window.runArchetypePipeline === 'function') {
        await window.runArchetypePipeline();
        await saveCheckpoint('Lumen three-pass analysis');
      }
    });
    $('lumen-save').addEventListener('click', () => saveCheckpoint('Manual checkpoint'));
    $('lumen-new').addEventListener('click', startNewInvestigation);
    $('lumen-backup').addEventListener('click', downloadBackup);
    $('lumen-investigation-list').addEventListener('change', async event => {
      await switchInvestigationSafely(event.target.value);
    });

    window.addEventListener('lumen:source-processed', async event => {
      const detail = event.detail || {};
      if (!activeSource || detail.filename !== activeSource.name || detail.sha256 !== activeSource.sha256) return;
      activeSource.sanitizedText = String(detail.sanitizedText || '');
      try {
        activeSource.sanitizedSha256 = await digest(activeSource.sanitizedText);
      } catch (_) {
        activeSource.sanitizedSha256 = '';
      }
      activeSource.quarantined = Boolean(detail.quarantined || !activeSource.sanitizedText || !/^[a-f0-9]{64}$/i.test(activeSource.sanitizedSha256));
      state.attachedFullText = activeSource.sanitizedText;
      state.attachedQuarantined = activeSource.quarantined;
      state.attachedContext = selectRelevantContext($('lumen-investigation-question')?.value || '', state.attachedFullText);
      try {
        await putRecord(activeSource.id, 'investigation_source', activeSource);
        const checkpointSaved = await saveCheckpoint('Source parsed and safety-reviewed', true);
        if (!checkpointSaved) {
          setStatus('Source checks completed, but the investigation checkpoint could not be saved. Export the source before continuing.', 'error');
          return;
        }
        setStatus(activeSource.quarantined ? 'Source quarantined by the import guard. It is preserved locally but excluded from model context.' : 'Import checks passed. The source is retained locally; its origin, authorship, and factual claims are not independently authenticated.', activeSource.quarantined ? 'warning' : 'success');
      } catch (error) {
        setStatus('Could not update the source record: ' + error.message, 'error');
      }
    });

    const observer = new MutationObserver(() => {
      if (isRestoring) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveCheckpoint('Conversation updated', true), 900);
    });
    const chat = $('chat-log');
    if (chat) observer.observe(chat, { childList: true, subtree: true });

    const originalUpload = window.handleFileUpload;
    if (typeof originalUpload === 'function') {
      window.handleFileUpload = function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.name.toLowerCase().endsWith('.stl')) return originalUpload.apply(this, arguments);
        if (!Number.isSafeInteger(file.size) || file.size > MAX_SOURCE_BYTES) {
          setStatus('File exceeds the 120 MB browser archive limit. Use a smaller text export or a future chunked-import workflow.', 'error');
          event.target.value = '';
          return;
        }
        file.text().then(async fullText => {
          if (fullText.length > MAX_SOURCE_BYTES) throw new Error('File exceeds the 120 MB browser archive limit. Use a smaller text export.');
          let backup = null;
          try { backup = JSON.parse(fullText); } catch (_) {}
          if (backup?.format === 'LUMEN_INVESTIGATION_BACKUP_V1') {
            const checkpointValidation = validateCheckpointRecord(backup.checkpoint);
            if (!checkpointValidation.ok) throw new Error('Backup checkpoint rejected: ' + checkpointValidation.error);
            const checkpoint = checkpointValidation.value;
            if (backup.exportedAt !== undefined && !isValidDateString(backup.exportedAt)) {
              throw new Error('Backup export timestamp is invalid.');
            }
            if (backup.checkpoint_sha256 !== undefined) {
              if (typeof backup.checkpoint_sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(backup.checkpoint_sha256)) {
                throw new Error('Backup checkpoint digest is malformed.');
              }
              const checkpointHash = await digest(JSON.stringify(backup.checkpoint));
              if (checkpointHash !== backup.checkpoint_sha256.toLowerCase()) {
                throw new Error('Backup checkpoint digest mismatch. The checkpoint was not restored.');
              }
            }
            const sourceValidation = validateBackupSource(backup.source ?? null, checkpoint);
            if (!sourceValidation.ok) throw new Error('Backup source rejected: ' + sourceValidation.error);
            const source = sourceValidation.value;
            if (source) {
              const actualHash = await digest(source.text);
              if (actualHash !== source.sha256 || source.id !== 'SOURCE_' + actualHash) {
                throw new Error('Backup source checksum mismatch. The investigation was not restored with this source.');
              }
              checkpoint.sourceQuarantined = true;
              await putRecord(source.id, 'investigation_source', source);
            }
            await putRecord(STORE_PREFIX + checkpoint.id, 'investigation_checkpoint', checkpoint);
            await refreshInvestigationList();
            const restored = await loadInvestigation(checkpoint.id);
            if (!restored) throw new Error('Backup was stored, but its checkpoint could not be opened. The source remains quarantined.');
            if (source?.text) {
              const restoredFile = new File([source.text], source.name, { type: 'text/plain' });
              state.attachedQuarantined = true;
              state.attachedFullText = '';
              state.attachedContext = 'Restored source is being checked by the current import safeguards.';
              originalUpload.call(this, { target: { files: [restoredFile], value: '' } });
              setStatus('Investigation restored. Its source is being rechecked before Lumen can use it.', 'info');
            } else {
              setStatus(backup.checkpoint_sha256
                ? 'Investigation backup validated and restored in this browser.'
                : 'Legacy investigation backup validated and restored. It has no checkpoint digest; source content remains unverified.', 'warning');
            }
            event.target.value = '';
            return;
          }
          const sha256 = await digest(fullText);
          activeSource = { id: 'SOURCE_' + sha256, name: file.name, size: file.size, sha256, text: fullText, importedAt: new Date().toISOString() };
          state.attachedFullText = fullText;
          state.attachedFilename = file.name;
          state.attachedHash = sha256;
          state.attachedContext = selectRelevantContext($('lumen-investigation-question')?.value || '', fullText);
          await putRecord(activeSource.id, 'investigation_source', activeSource);
          state.attachedQuarantined = true;
          state.attachedFullText = '';
          state.attachedContext = 'Source import is still being checked; it is not available to the model yet.';
          originalUpload.call(this, event);
          updateSourceLabel();
          const checkpointSaved = await saveCheckpoint('Source imported', true);
          setStatus(checkpointSaved
            ? 'Full source saved in this browser. Lumen will use it only after guarded import processing completes.'
            : 'Source was stored, but the investigation checkpoint failed. Export the source backup before continuing.',
            checkpointSaved ? 'info' : 'error');
        }).catch(error => setStatus('Import failed: ' + error.message, 'error'));
        return;
      };
    }
  }

  function updateSourceLabel() {
    $('lumen-source-label').textContent = activeSource ? activeSource.name : 'No source imported';
    $('lumen-source-note').textContent = activeSource
      ? activeSource.size.toLocaleString() + ' bytes · SHA-256 ' + activeSource.sha256.slice(0, 16) + '… · full text retained locally'
      : 'Import a text, Markdown, JSON, or CSV file from your device.';
  }

  function collectConversation() {
    return Array.from($('chat-log')?.querySelectorAll('.msg') || []).map(node => {
      const meta = node.querySelector('.msg-meta')?.innerText || '';
      const content = node.cloneNode(true);
      content.querySelector('.msg-meta')?.remove();
      return { role: node.classList.contains('user') ? 'user' : 'assistant', meta, text: content.innerText || '' };
    });
  }

  async function saveCheckpoint(reason = 'Checkpoint', quiet = false) {
    if (isRestoring) return false;
    try {
      if (!activeId) activeId = makeId();
      const now = new Date().toISOString();
      const title = $('lumen-investigation-title')?.value.trim() || 'Untitled investigation';
      const question = $('lumen-investigation-question')?.value.trim() || '';
      const role = $('persona-select')?.value || 'base';
      const records = await getRecords();
      const previous = records.find(record => record.id === STORE_PREFIX + activeId)?.data || {};
      const events = Array.isArray(previous.events) ? previous.events.slice() : [];
      events.push({ at: now, event: reason, latestResponse: state.latestDossier || '' });
      const checkpoint = {
        id: activeId, title, question, role, updatedAt: now,
        sourceId: activeSource?.id || previous.sourceId || null,
        sourceName: activeSource?.name || previous.sourceName || null,
        sourceSha256: activeSource?.sha256 || previous.sourceSha256 || null,
        sourceQuarantined: Boolean(state.attachedQuarantined),
        conversation: collectConversation(),
        chatHistory: Array.isArray(state.chatHistory) ? state.chatHistory.slice(-4) : [],
        events: events.slice(-80),
        status: 'LOCAL_CHECKPOINT'
      };
      await putRecord(STORE_PREFIX + activeId, 'investigation_checkpoint', checkpoint);
      try { window.LumenStorage.set('LUMEN_ACTIVE_INVESTIGATION', activeId); } catch (_) {}
      await refreshInvestigationList();
      setStatus('Saved in this browser · ' + new Date(now).toLocaleString(), 'success');
      if (!quiet) setStatus('Checkpoint saved in this browser. Download a backup to move it elsewhere.', 'success');
      return true;
    } catch (error) {
      setStatus('Checkpoint not saved: ' + error.message, 'error');
      return false;
    }
  }
  async function refreshInvestigationList() {
    const select = $('lumen-investigation-list');
    if (!select) return;
    try {
      const records = await getRecords();
      const investigations = records.filter(record => record.kind === 'investigation_checkpoint' && record.data);
      investigations.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
      select.innerHTML = '';
      if (!investigations.length) {
        select.add(new Option('No saved investigations yet', ''));
        return;
      }
      investigations.forEach(record => {
        const data = record.data;
        select.add(new Option((data.title || 'Untitled') + ' · ' + new Date(data.updatedAt || record.updated_at).toLocaleDateString(), data.id));
      });
      if (activeId) select.value = activeId;
    } catch (error) {
      setStatus('Archive unavailable: ' + error.message, 'error');
    }
  }

  async function loadInvestigation(id) {
    try {
      const records = await getRecords();
      const record = records.find(item => item.id === STORE_PREFIX + id && item.kind === 'investigation_checkpoint');
      if (!record) throw new Error('Saved investigation not found.');
      const validation = validateCheckpointRecord(record.data);
      if (!validation.ok) throw new Error('Saved checkpoint rejected: ' + validation.error);
      const data = validation.value;
      const nextSource = data.sourceId ? records.find(item => item.id === data.sourceId)?.data || null : null;
      let hasSafetyReviewedSource = Boolean(
        nextSource &&
        nextSource.quarantined === false &&
        typeof nextSource.sanitizedText === 'string' &&
        nextSource.sanitizedText.length > 0 &&
        typeof nextSource.sanitizedSha256 === 'string' &&
        /^[a-f0-9]{64}$/i.test(nextSource.sanitizedSha256)
      );
      if (hasSafetyReviewedSource) {
        try {
          hasSafetyReviewedSource = await digest(nextSource.sanitizedText) === nextSource.sanitizedSha256.toLowerCase();
        } catch (_) {
          hasSafetyReviewedSource = false;
        }
      }

      isRestoring = true;
      activeId = data.id;
      $('lumen-investigation-title').value = data.title;
      $('lumen-investigation-question').value = data.question;
      if ($('persona-select')) {
        $('persona-select').value = data.role;
        window.setPersona?.(data.role);
      }
      state.chatHistory = data.chatHistory;
      state.latestDossier = data.chatHistory.filter(item => item.role === 'assistant').at(-1)?.content || '';
      const chat = $('chat-log');
      if (chat) {
        chat.replaceChildren();
        data.conversation.forEach(message => {
          window.appendChat?.(message.role === 'user' ? 'user' : 'lumen', message.text, message.meta || 'RESTORED CHECKPOINT');
        });
      }
      activeSource = nextSource;
      state.attachedFullText = hasSafetyReviewedSource ? activeSource.sanitizedText : '';
      state.attachedFilename = activeSource?.name || '';
      state.attachedHash = activeSource?.sha256 || '';
      state.attachedQuarantined = Boolean(data.sourceQuarantined || (activeSource && !hasSafetyReviewedSource));
      state.attachedContext = selectRelevantContext(data.question, state.attachedFullText);
      updateSourceLabel();
      try { window.LumenStorage.set('LUMEN_ACTIVE_INVESTIGATION', activeId); } catch (_) {}
      const sourceMissing = Boolean(data.sourceId && !activeSource);
      setStatus(
        sourceMissing
          ? 'Checkpoint restored, but its source record is missing. Re-import the original source before relying on its excerpts.'
          : activeSource && !hasSafetyReviewedSource
            ? 'Checkpoint restored, but its source has not passed the current import review. Re-import the source before Lumen can use it.'
            : 'Restored local checkpoint · ' + new Date(data.updatedAt).toLocaleString(),
        sourceMissing || (activeSource && !hasSafetyReviewedSource) ? 'warning' : 'success'
      );
      return true;
    } catch (error) {
      setStatus('Could not restore investigation: ' + error.message, 'error');
      return false;
    } finally {
      isRestoring = false;
    }
  }

  async function switchInvestigationSafely(targetId) {
    if (!targetId || targetId === activeId) return true;
    const saved = await saveCheckpoint('Checkpoint before switching investigations', true);
    if (!saved) {
      const select = $('lumen-investigation-list');
      if (select) select.value = activeId || '';
      setStatus('Could not switch investigations because the current work was not checkpointed. Your current session remains open.', 'error');
      return false;
    }
    return await loadInvestigation(targetId);
  }

  async function startNewInvestigation() {
    const saved = await saveCheckpoint('Checkpoint before starting a new investigation', true);
    if (!saved) {
      setStatus('Could not start a new investigation because the current work was not checkpointed. Your current session remains open.', 'error');
      return;
    }
    isRestoring = true;
    activeId = makeId();
    activeSource = null;
    state.attachedFullText = '';
    state.attachedFilename = '';
    state.attachedContext = '';
    state.attachedHash = '';
    state.attachedQuarantined = false;
    state.chatHistory = [];
    state.latestDossier = '';
    $('lumen-investigation-title').value = '';
    $('lumen-investigation-question').value = '';
    if ($('persona-select')) {
      $('persona-select').value = 'base';
      window.setPersona?.('base');
    }
    const chat = $('chat-log');
    if (chat) chat.innerHTML = '';
    window.appendChat?.('lumen', 'A new investigation is ready. Name it, state the question, and import any source material.', 'RESEARCH DESK // NEW INVESTIGATION');
    isRestoring = false;
    updateSourceLabel();
    await saveCheckpoint('New investigation created');
    await refreshInvestigationList();
  }

  async function downloadBackup() {
    try {
      const records = await getRecords();
      const checkpoint = records.find(record => record.id === STORE_PREFIX + activeId)?.data;
      if (!checkpoint) throw new Error('Save a checkpoint before downloading a backup.');
      const validation = validateCheckpointRecord(checkpoint);
      if (!validation.ok) throw new Error('Checkpoint cannot be exported: ' + validation.error);
      const source = validation.value.sourceId
        ? records.find(record => record.id === validation.value.sourceId)?.data || null
        : null;
      if (validation.value.sourceId && !source) throw new Error('The checkpoint references a missing source record. Export is paused to avoid creating an incomplete backup.');
      const checkpointForBackup = {
        ...validation.value,
        sourceQuarantined: Boolean(validation.value.sourceId)
      };
      let sourceForBackup = null;
      if (source) {
        const sourceValidation = validateBackupSource(source, checkpointForBackup);
        if (!sourceValidation.ok) throw new Error('Source cannot be exported: ' + sourceValidation.error);
        const sourceHash = await digest(source.text);
        if (sourceHash !== source.sha256) throw new Error('Source record digest mismatch. Export is paused.');
        sourceForBackup = sourceValidation.value;
      }
      const checkpointHash = await digest(JSON.stringify(checkpointForBackup));
      const payload = {
        format: 'LUMEN_INVESTIGATION_BACKUP_V1',
        exportedAt: new Date().toISOString(),
        checkpoint: checkpointForBackup,
        checkpoint_sha256: checkpointHash,
        source: sourceForBackup
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (checkpointForBackup.title || 'lumen-investigation').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 80) + '.lumen.json';
      link.click();
      URL.revokeObjectURL(url);
      setStatus('Backup downloaded with checkpoint integrity digest. Its source will be rechecked when imported elsewhere.', 'success');
    } catch (error) {
      setStatus('Backup failed: ' + error.message, 'error');
    }
  }

  async function restoreLatest() {
    await refreshInvestigationList();
    const records = await getRecords().catch(error => {
      setStatus('Archive unavailable: ' + error.message, 'error');
      return null;
    });
    if (!records) return;
    let wanted = null;
    try { wanted = window.LumenStorage.get('LUMEN_ACTIVE_INVESTIGATION'); } catch (_) {}
    const latest = records.find(record => record.id === STORE_PREFIX + wanted) ||
      records.filter(record => record.kind === 'investigation_checkpoint').sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))[0];
    if (latest?.data?.id) await loadInvestigation(latest.data.id);
    else setStatus('Ready. Import a source or enter a question to begin.', 'info');
  }

  window.LumenResearchDesk = Object.freeze({
    openInvestigation: switchInvestigationSafely,
    refresh: refreshInvestigationList
  });

  function init() {
    buildWorkspace();
    const roleSelect = $('persona-select');
    const syncMode = () => {
      const role = roleSelect?.value || 'base';
      $('lumen-mode-label').textContent = role === 'base'
        ? 'Research Steward · Garden Curator'
        : 'Specialist · ' + (roleSelect.selectedOptions[0]?.textContent || role);
    };
    roleSelect?.addEventListener('change', syncMode);
    syncMode();
    updateSourceLabel();
    const question = $('lumen-investigation-question');
    question?.addEventListener('input', () => {
      state.attachedContext = selectRelevantContext(question.value, state.attachedFullText);
    });
    restoreLatest();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
