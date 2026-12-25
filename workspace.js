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
  let activeId = null;
  let activeSource = null;
  let saveTimer = null;
  let isRestoring = false;

  const makeId = () => (window.crypto?.randomUUID?.() || ('inv-' + Date.now() + '-' + Math.random().toString(16).slice(2)));
  const digest = async (value) => {
    if (!window.crypto?.subtle) throw new Error('Secure SHA-256 is unavailable in this browser context.');
    const bytes = new TextEncoder().encode(value);
    const hash = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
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

  function buildWorkspace() {
    const main = document.querySelector('main');
    const header = document.querySelector('header');
    const roleSelect = $('persona-select');
    const left = main.querySelector('.panel-left');
    const stage = $('avatar-stage');
    const right = main.querySelector('.panel-right');

    const workspace = document.createElement('section');
    workspace.id = 'lumen-research-desk';
    workspace.innerHTML = `
      <div class="desk-heading">
        <div>
          <p class="desk-eyebrow">LUMEN · RESEARCH DESK</p>
          <h1>What are we working on?</h1>
          <p class="desk-intro">Keep an investigation together, ask Lumen to work on it, and save a checkpoint you can return to.</p>
        </div>
        <div class="desk-mode">
          <span>WORKING MODE</span>
          <strong id="lumen-mode-label">Research Steward · Garden Curator</strong>
          <small>Manual, bounded sessions. No background cycle is implied.</small>
        </div>
      </div>
      <div class="desk-fields">
        <label>Investigation name
          <input id="lumen-investigation-title" type="text" maxlength="160" placeholder="e.g. The Physical Foundations of Imagination">
        </label>
        <label>What are we trying to understand?
          <textarea id="lumen-investigation-question" rows="2" placeholder="State the central question or the next thing you want Lumen to investigate."></textarea>
        </label>
      </div>
      <div class="desk-controls">
        <label class="desk-role">Lumen's role
          <span id="lumen-role-slot"></span>
        </label>
        <div class="desk-actions">
          <button type="button" class="desk-primary" id="lumen-import-source">Import research file</button>
          <button type="button" class="desk-primary" id="lumen-ask">Ask Lumen to work</button>
          <button type="button" id="lumen-save">Save checkpoint</button>
          <button type="button" id="lumen-new">New investigation</button>
          <button type="button" id="lumen-backup">Download backup</button>
        </div>
      </div>
      <div class="desk-status-row">
        <div class="desk-source"><span>ACTIVE SOURCE</span><strong id="lumen-source-label">No source imported</strong><small id="lumen-source-note">Import a text, Markdown, JSON, or CSV file from your device.</small></div>
        <div class="desk-save"><span>CHECKPOINT</span><strong id="lumen-save-status" data-kind="info">Not saved yet</strong><small id="lumen-storage-note">Saved checkpoints stay in this browser until exported or connected to a durable archive.</small></div>
        <label class="desk-load">OPEN SAVED INVESTIGATION
          <select id="lumen-investigation-list"><option value="">No saved investigations yet</option></select>
        </label>
      </div>
      <div class="desk-disclosure">
        <details id="lumen-system-details">
          <summary>System health, telemetry and 3D visualizer</summary>
          <div id="lumen-system-content"></div>
        </details>
        <details id="lumen-tools-details">
          <summary>All workstations, specialist tools and advanced controls</summary>
          <p class="desk-note">All existing Lumen tools remain available here. Some instruments require a local Hoshi or Lumen API service, or use their linked GitHub Actions runner. The Veyra Atelier dialog includes that runner link.</p>
          <div id="lumen-tools-content"></div>
        </details>
      </div>
    `;

    header.insertAdjacentElement('afterend', workspace);

    if (roleSelect) $('lumen-role-slot').appendChild(roleSelect);
    if (left) $('lumen-system-content').appendChild(left);
    if (stage) $('lumen-system-content').appendChild(stage);
    $('lumen-system-details').addEventListener('toggle', () => {
      if ($('lumen-system-details').open) window.dispatchEvent(new Event('resize'));
    });

    const headerControls = document.createElement('div');
    headerControls.className = 'desk-header-controls';
    Array.from(header.querySelectorAll('.controls-group')).forEach(group => {
      if (group.querySelector('#persona-select')) group.querySelector('#persona-select')?.remove();
      if (group.children.length) headerControls.appendChild(group);
      else group.remove();
    });
    $('lumen-tools-content').prepend(headerControls);
    ['.tool-strip', '.curator-bar', '.scholar-bar'].forEach(selector => {
      const el = document.querySelector(selector);
      if (el) $('lumen-tools-content').appendChild(el);
    });

    const statusBadge = $('status-badge');
    const runePill = $('header-rune-sig');
    if (statusBadge) statusBadge.hidden = true;
    if (runePill) $('lumen-system-content').appendChild(runePill);
    const title = right?.querySelector('h2');
    if (title) title.textContent = 'Lumen conversation';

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
      const targetId = event.target.value;
      if (!targetId || targetId === activeId) return;
      await saveCheckpoint('Checkpoint before switching investigations', true);
      await loadInvestigation(targetId);
    });

    window.addEventListener('lumen:source-processed', async event => {
      const detail = event.detail || {};
      if (!activeSource || detail.filename !== activeSource.name || detail.sha256 !== activeSource.sha256) return;
      activeSource.sanitizedText = String(detail.sanitizedText || '');
      activeSource.quarantined = Boolean(detail.quarantined);
      state.attachedFullText = activeSource.sanitizedText;
      state.attachedQuarantined = activeSource.quarantined;
      state.attachedContext = selectRelevantContext($('lumen-investigation-question')?.value || '', state.attachedFullText);
      try {
        await putRecord(activeSource.id, 'investigation_source', activeSource);
        await saveCheckpoint('Source parsed and safety-reviewed', true);
        setStatus(activeSource.quarantined ? 'Source quarantined by the import guard. It is preserved locally but excluded from model context.' : 'Source import reviewed. Full text is saved locally; keyword-matched excerpts are available to Lumen.', activeSource.quarantined ? 'warning' : 'success');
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
        file.text().then(async fullText => {
          if (fullText.length > 120_000_000) throw new Error('File exceeds the 120 MB browser archive limit. Use a smaller text export.');
          let backup = null;
          try { backup = JSON.parse(fullText); } catch (_) {}
          if (backup?.format === 'LUMEN_INVESTIGATION_BACKUP_V1' && backup.checkpoint?.id) {
            if (backup.source?.id) {
              const rawSource = String(backup.source.text || '');
              const actualHash = await digest(rawSource);
              if (actualHash !== backup.source.sha256 || backup.source.id !== 'SOURCE_' + actualHash) {
                throw new Error('Backup source checksum mismatch. The investigation was not restored with this source.');
              }
              backup.source.sanitizedText = '';
              backup.source.sanitizedSha256 = '';
              backup.source.quarantined = true;
              await putRecord(backup.source.id, 'investigation_source', backup.source);
            }
            await putRecord(STORE_PREFIX + backup.checkpoint.id, 'investigation_checkpoint', backup.checkpoint);
            await refreshInvestigationList();
            await loadInvestigation(backup.checkpoint.id);
            if (backup.source?.text) {
              const restoredFile = new File([backup.source.text], backup.source.name || 'restored-source.txt', { type: 'text/plain' });
              state.attachedQuarantined = true;
              state.attachedFullText = '';
              state.attachedContext = 'Restored source is being checked by the current import safeguards.';
              originalUpload.call(this, { target: { files: [restoredFile], value: '' } });
              setStatus('Investigation restored. Its source is being rechecked before Lumen can use it.', 'info');
            } else {
              setStatus('Investigation backup imported and restored in this browser.', 'success');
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
          await saveCheckpoint('Source imported');
          setStatus('Full source saved in this browser. Lumen will use it only after guarded import processing completes.', 'info');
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
    if (isRestoring) return;
    try {
      if (!activeId) activeId = makeId();
      const now = new Date().toISOString();
      const title = $('lumen-investigation-title')?.value.trim() || 'Untitled investigation';
      const question = $('lumen-investigation-question')?.value.trim() || '';
      const role = $('persona-select')?.value || 'base';
      const records = await getRecords();
      const previous = records.find(record => record.id === STORE_PREFIX + activeId)?.data || {};
      const events = Array.isArray(previous.events) ? previous.events : [];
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
      try { localStorage.setItem('LUMEN_ACTIVE_INVESTIGATION', activeId); } catch (_) {}
      await refreshInvestigationList();
      setStatus('Saved in this browser · ' + new Date(now).toLocaleString(), 'success');
      if (!quiet) setStatus('Checkpoint saved in this browser. Download a backup to move it elsewhere.', 'success');
    } catch (error) {
      setStatus('Checkpoint not saved: ' + error.message, 'error');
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
      const data = record.data;
      isRestoring = true;
      activeId = data.id;
      $('lumen-investigation-title').value = data.title || '';
      $('lumen-investigation-question').value = data.question || '';
      if ($('persona-select')) {
        $('persona-select').value = data.role || 'base';
        window.setPersona?.(data.role || 'base');
      }
      state.chatHistory = Array.isArray(data.chatHistory) ? data.chatHistory.slice(-4) : [];
      state.latestDossier = data.chatHistory?.filter(item => item.role === 'assistant').at(-1)?.content || '';
      const chat = $('chat-log');
      if (chat) {
        chat.innerHTML = '';
        (data.conversation || []).forEach(message => {
          window.appendChat?.(message.role === 'user' ? 'user' : 'lumen', message.text, message.meta || 'RESTORED CHECKPOINT');
        });
      }
      activeSource = data.sourceId ? records.find(item => item.id === data.sourceId)?.data || null : null;
      const hasSafetyReviewedSource = Boolean(activeSource && typeof activeSource.sanitizedText === 'string');
      state.attachedFullText = hasSafetyReviewedSource ? activeSource.sanitizedText : '';
      state.attachedFilename = activeSource?.name || '';
      state.attachedHash = activeSource?.sha256 || '';
      state.attachedQuarantined = Boolean(data.sourceQuarantined || activeSource?.quarantined || (activeSource && !hasSafetyReviewedSource));
      state.attachedContext = selectRelevantContext(data.question || '', state.attachedFullText);
      updateSourceLabel();
      try { localStorage.setItem('LUMEN_ACTIVE_INVESTIGATION', activeId); } catch (_) {}
      setStatus(activeSource && !hasSafetyReviewedSource ? 'Checkpoint restored, but this older source record has not passed the current import review. Re-import the source before using it.' : 'Restored local checkpoint · ' + new Date(data.updatedAt).toLocaleString(), activeSource && !hasSafetyReviewedSource ? 'warning' : 'success');
    } catch (error) {
      setStatus('Could not restore investigation: ' + error.message, 'error');
    } finally {
      isRestoring = false;
    }
  }

  async function startNewInvestigation() {
    await saveCheckpoint('Checkpoint before starting a new investigation', true);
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
      const source = checkpoint.sourceId ? records.find(record => record.id === checkpoint.sourceId)?.data || null : null;
      const payload = { format: 'LUMEN_INVESTIGATION_BACKUP_V1', exportedAt: new Date().toISOString(), checkpoint, source };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (checkpoint.title || 'lumen-investigation').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 80) + '.lumen.json';
      link.click();
      URL.revokeObjectURL(url);
      setStatus('Backup downloaded. Keep it somewhere safe; it can be imported into Lumen later.', 'success');
    } catch (error) {
      setStatus('Backup failed: ' + error.message, 'error');
    }
  }

  async function restoreLatest() {
    await refreshInvestigationList();
    const records = await getRecords().catch(() => []);
    let wanted = null;
    try { wanted = localStorage.getItem('LUMEN_ACTIVE_INVESTIGATION'); } catch (_) {}
    const latest = records.find(record => record.id === STORE_PREFIX + wanted) ||
      records.filter(record => record.kind === 'investigation_checkpoint').sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))[0];
    if (latest?.data?.id) await loadInvestigation(latest.data.id);
    else setStatus('Ready. Import a source or enter a question to begin.', 'info');
  }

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
