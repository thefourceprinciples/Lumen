/* Garden-first Lumen shell.
   The Hoshi Garden remains the source of the live Garden visualization.
   Lumen's existing conversation, provider routing, archetypes, and controls
   are preserved and mounted as the persistent companion / advanced observatory. */
(() => {
  'use strict';

  const GARDEN_URL = 'https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html';
  const $ = (id) => document.getElementById(id);

  function element(tag, attrs = {}, html = '') {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'className') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value);
    }
    if (html) node.innerHTML = html;
    return node;
  }

  function openAdvanced(targetId) {
    const details = $('lumen-legacy-observatory');
    if (details) details.open = true;
    if (targetId) requestAnimationFrame(() => $(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  function focusLumen(prompt) {
    if (document.body.classList.contains('lumen-companion-collapsed')) $('lumen-garden-companion-button')?.click();
    const input = $('prompt-input');
    if (!input) return;
    if (prompt && !input.value.trim()) input.value = prompt;
    input.focus();
    input.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }

  function mount() {
    if ($('lumen-garden-experience') || new URLSearchParams(location.search).get('legacy') === '1') return;
    const header = document.querySelector('body > header');
    const nav = $('lumen-destination-nav');
    const main = document.querySelector('body > main');
    const companion = main?.querySelector('.panel-right');
    const leftPanel = main?.querySelector('.panel-left');
    if (!header || !main || !companion || !leftPanel) return;

    const experience = element('section', { id: 'lumen-garden-experience', 'aria-label': 'Lumen Garden experience' });
    experience.innerHTML = `
      <header class="lumen-garden-topbar">
        <div class="lumen-garden-brand">
          <div class="lumen-garden-mark" aria-hidden="true">✧</div>
          <div><div class="lumen-garden-wordmark">LUMEN</div><div class="lumen-garden-subtitle">A living knowledge institution</div></div>
        </div>
        <nav class="lumen-garden-nav" aria-label="Primary destinations">
          <button type="button" data-destination="garden" aria-current="page">The Garden</button>
          <button type="button" data-destination="knowledge">Knowledge</button>
          <button type="button" data-destination="research">Research</button>
          <button type="button" data-destination="workbench">Create &amp; Workbench</button>
          <button type="button" data-destination="stewardship">Stewardship</button>
        </nav>
        <div class="lumen-garden-actions">
          <button type="button" id="lumen-garden-avatar" title="Open the original Lumen observatory and avatar">Lumen model</button>
          <button type="button" class="primary" id="lumen-garden-companion-button" aria-expanded="true" aria-controls="lumen-garden-companion-content">Companion</button>
        </div>
      </header>
      <div class="lumen-garden-layout">
        <section class="lumen-garden-main">
          <div class="lumen-garden-intro">
            <div>
              <div class="lumen-garden-eyebrow">THE LIVING KNOWLEDGE INSTITUTE</div>
              <h1>A place for knowledge to grow.</h1>
              <p>Explore the Garden, follow connections between subjects, and investigate what remains unknown. Lumen stays beside you as a guide—not an authority over what the archive contains.</p>
            </div>
            <div class="lumen-garden-state">GARDEN · HOSHI VISUALIZATION</div>
          </div>
          <section class="lumen-garden-scene" aria-label="Native Garden observatory">
            <div class="lumen-garden-scene-head">
              <strong>THE GARDEN OBSERVATORY</strong>
              <a href="${GARDEN_URL}" target="_blank" rel="noopener noreferrer">Open full Hoshi Garden ↗</a>
            </div>
            <div id="lumen-garden-native-scene"></div>
            <div class="lumen-garden-source-frame" aria-hidden="true">
              <iframe id="lumen-hoshi-garden-frame" title="Hoshi Garden read-only data source" loading="eager" tabindex="-1" referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </div>
          </section>
          <div class="lumen-garden-shortcuts" aria-label="Explore the institute">
            <button class="lumen-garden-shortcut" type="button" data-shortcut="knowledge">
              <span class="glyph" aria-hidden="true">⌕</span><span><strong>Explore knowledge</strong><small>Find records, sources, evidence, and the Almanac.</small></span>
            </button>
            <button class="lumen-garden-shortcut" type="button" data-shortcut="research">
              <span class="glyph" aria-hidden="true">⌁</span><span><strong>Begin an investigation</strong><small>Ask a question and work with Lumen's existing research tools.</small></span>
            </button>
            <button class="lumen-garden-shortcut" type="button" data-shortcut="stewardship">
              <span class="glyph" aria-hidden="true">⚖</span><span><strong>Steward the archive</strong><small>Inspect provenance, reviews, and institutional safeguards.</small></span>
            </button>
          </div>
        </section>
        <aside class="lumen-garden-companion" aria-label="Lumen companion">
          <div class="lumen-garden-companion-head">
            <div class="lumen-garden-guide">
              <div class="lumen-garden-guide-orb" aria-hidden="true">✧</div>
              <div><strong>LUMEN</strong><small>Companion · Contextual guide</small></div>
            </div>
            <button type="button" class="lumen-garden-companion-toggle" id="lumen-garden-collapse" aria-expanded="true" aria-controls="lumen-garden-companion-content" title="Collapse companion">Collapse</button>
          </div>
          <div id="lumen-garden-companion-content"></div>
        </aside>
      </div>`;

    const legacy = element('details', { id: 'lumen-legacy-observatory' });
    const summary = element('summary', { text: 'ADVANCED OBSERVATORY · ORIGINAL AVATAR, TELEMETRY, 10 WORKSTATIONS & ENGINEERING CONTROLS' });
    legacy.appendChild(summary);
    document.body.insertBefore(experience, header);
    document.body.insertBefore(legacy, header);
    legacy.appendChild(header);
    if (nav) legacy.appendChild(nav);
    legacy.appendChild(main);

    const companionMount = $('lumen-garden-companion-content');
    companionMount.appendChild(companion);

    document.body.classList.add('lumen-garden-mode');
    if (matchMedia('(max-width: 820px)').matches) {
      document.body.classList.add('lumen-companion-collapsed');
      $('lumen-garden-collapse').setAttribute('aria-expanded', 'false');
      $('lumen-garden-companion-button').setAttribute('aria-expanded', 'false');
      $('lumen-garden-collapse').textContent = 'Expand';
    }

    function toggleCompanion() {
      const collapsed = document.body.classList.toggle('lumen-companion-collapsed');
      const expanded = !collapsed;
      $('lumen-garden-companion-button').setAttribute('aria-expanded', String(expanded));
      $('lumen-garden-collapse').setAttribute('aria-expanded', String(expanded));
      $('lumen-garden-collapse').textContent = expanded ? 'Collapse' : 'Expand';
    }
    $('lumen-garden-companion-button').addEventListener('click', () => {
      if (document.body.classList.contains('lumen-companion-collapsed')) toggleCompanion();
      else focusLumen();
    });
    $('lumen-garden-collapse').addEventListener('click', toggleCompanion);
    $('lumen-garden-avatar').addEventListener('click', () => openAdvanced('avatar-stage'));

    function navigate(destination) {
      document.querySelectorAll('[data-destination]').forEach(button => {
        if (button.dataset.destination === destination) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
      switch (destination) {
        case 'garden':
          $('lumen-garden-native-scene')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          break;
        case 'knowledge':
          if (window.LumenNavigation?.activate) window.LumenNavigation.activate('knowledge');
          else if (typeof window.openAlmanacViewer === 'function') window.openAlmanacViewer();
          else openAdvanced();
          break;
        case 'research':
          if (window.LumenNavigation?.activate) window.LumenNavigation.activate('research');
          else focusLumen('Help me investigate a question connected to the Garden.');
          break;
        case 'workbench':
          openAdvanced();
          if (window.LUMEN_STATE && !window.LUMEN_STATE.allToolsOpen) window.toggleAllTools?.();
          break;
        case 'stewardship':
          if (window.LumenProvenanceHub?.openModal) window.LumenProvenanceHub.openModal();
          else openAdvanced();
          break;
      }
    }
    experience.querySelectorAll('[data-destination]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.destination)));
    experience.querySelectorAll('[data-shortcut]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.shortcut)));

    const oldPrompt = $('prompt-input');
    if (oldPrompt) oldPrompt.setAttribute('aria-label', 'Ask Lumen about the Garden or begin an investigation');

    const gardenFrame = $('lumen-hoshi-garden-frame');
    const gardenScene = window.LumenGardenScene?.mount($('lumen-garden-native-scene'), requestGardenHistory);
    $('lumen-garden-native-scene').addEventListener('lumen:garden-ask', event => {
      const r = event.detail;
      const input = $('prompt-input');
      if (!input || !r) return;
      const context = 'Investigate this Garden Tree with me: ' + r.label +
        '\nSource reference: ' + r.system + ':' + r.localId +
        '\nPlot: ' + r.plot + '\nStage: ' + r.stage +
        '\nRecorded description: ' + (r.invariant || 'Not supplied') +
        '\nExplain what is known, what is uncertain, and which sources would help verify it.';
      if (input.value.trim() && input.value !== context) {
        if (!window.confirm('Replace your unsent prompt with this Tree context?')) return;
      }
      input.value = context;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      focusLumen();
    });
    const gardenOrigin = new URL(GARDEN_URL).origin;
    let gardenRequestSequence = 0;
    let activeGardenRequest = '';
    let gardenResponseTimer = null;
    let activeHistoryRequest = '';
    let activeHistoryLocalId = '';
    let historyResponseTimer = null;

    function requestGardenHistory(localId) {
      if (!gardenFrame?.contentWindow || typeof localId !== 'string' || !localId.trim()) return;
      activeHistoryLocalId = localId;
      activeHistoryRequest = 'lumen-history-' + Date.now() + '-' + (++gardenRequestSequence);
      gardenFrame.contentWindow.postMessage({
        type: 'LKI_GARDEN_HISTORY_REQUEST_V1',
        request_id: activeHistoryRequest,
        local_id: localId
      }, gardenOrigin);
      window.clearTimeout(historyResponseTimer);
      historyResponseTimer = window.setTimeout(() => {
        gardenScene?.setHistory(localId, { availability: 'unavailable', reason: 'history_timeout' });
      }, 5000);
    }

    function requestGardenSnapshot() {
      if (!gardenFrame?.contentWindow) return;
      activeGardenRequest = 'lumen-garden-' + Date.now() + '-' + (++gardenRequestSequence);
      gardenFrame.contentWindow.postMessage({
        type: 'LKI_GARDEN_SNAPSHOT_REQUEST_V1',
        request_id: activeGardenRequest
      }, gardenOrigin);
      window.clearTimeout(gardenResponseTimer);
      gardenResponseTimer = window.setTimeout(() => {
        retry.disabled = false;
        retry.textContent = 'Retry Garden connection';
        gardenScene?.setUnavailable('Hoshi did not provide a supported snapshot. Archive availability is unknown. Retry or open the full Hoshi Garden.');
      }, 9000);
    }

    window.addEventListener('message', event => {
      if (event.source !== gardenFrame?.contentWindow || event.origin !== gardenOrigin || !event.data) return;
      if (event.data.type === 'HOSHI_GARDEN_BRIDGE_READY_V1') {
        requestGardenSnapshot();
        return;
      }
      if (event.data.type === 'HOSHI_GARDEN_HISTORY_RESPONSE_V1') {
        if (event.data.request_id !== activeHistoryRequest || event.data.local_id !== activeHistoryLocalId) return;
        window.clearTimeout(historyResponseTimer);
        gardenScene?.setHistory(event.data.local_id, event.data.history);
        return;
      }
      if (
        event.data.type !== 'HOSHI_GARDEN_SNAPSHOT_RESPONSE_V1' ||
        event.data.request_id !== activeGardenRequest
      ) return;
      window.clearTimeout(gardenResponseTimer);
      const accepted = gardenScene?.setSnapshot(event.data.snapshot);
      retry.disabled = false;
      retry.textContent = 'Refresh Garden connection';
      if (!accepted) retry.textContent = 'Retry Garden connection';
    });

    // Cross-origin iframe load does not establish bridge or archive availability.
    // A bounded request timeout is the observable failure condition.
    const retry = element('button', { type: 'button', id: 'lumen-garden-retry', text: 'Retry Garden connection' });
    const recovery = element('div', { className: 'lumen-garden-recovery' });
    recovery.appendChild(retry);
    $('lumen-garden-native-scene')?.appendChild(recovery);
    function reconnectGarden() {
      window.clearTimeout(gardenResponseTimer);
      window.clearTimeout(historyResponseTimer);
      activeGardenRequest = '';
      activeHistoryRequest = '';
      activeHistoryLocalId = '';
      retry.disabled = true;
      retry.textContent = 'Connecting…';
      gardenScene?.setUnavailable('Connecting to the Hoshi visualization bridge. Archive availability is not yet known.');
      if (gardenFrame) gardenFrame.src = GARDEN_URL;
      window.clearTimeout(gardenResponseTimer);
      gardenResponseTimer = window.setTimeout(() => {
        retry.disabled = false;
        retry.textContent = 'Retry Garden connection';
        gardenScene?.setUnavailable('Hoshi visualization bridge did not respond. Archive availability is unknown. Retry or open the full Hoshi Garden.');
      }, 12000);
    }
    retry.addEventListener('click', reconnectGarden);
    gardenFrame?.addEventListener('load', requestGardenSnapshot);
    reconnectGarden();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
