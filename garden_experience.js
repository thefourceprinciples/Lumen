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
    document.body.classList.remove('lumen-companion-collapsed');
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
          <button type="button" class="primary" id="lumen-garden-companion-button">Companion</button>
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
          <section class="lumen-garden-scene" aria-label="Hoshi Garden visualization">
            <div class="lumen-garden-scene-head">
              <strong>THE GARDEN OBSERVATORY</strong>
              <span>Live interface · Hoshi Engine</span>
            </div>
            <div class="lumen-garden-frame">
              <iframe id="lumen-hoshi-garden-frame" title="Hoshi Garden knowledge visualization" src="${GARDEN_URL}" loading="eager" referrerpolicy="strict-origin-when-cross-origin"></iframe>
              <div class="lumen-garden-frame-note">Garden records and visualization are served by Hoshi.</div>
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
            <button type="button" class="lumen-garden-companion-toggle" id="lumen-garden-collapse" aria-expanded="true" title="Collapse companion">Collapse</button>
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
          $('lumen-hoshi-garden-frame')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          break;
        case 'knowledge':
          if (typeof window.openAlmanacViewer === 'function') window.openAlmanacViewer();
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

    const frame = $('lumen-hoshi-garden-frame');
    let frameNoticeTimer = window.setTimeout(() => {
      const note = experience.querySelector('.lumen-garden-frame-note');
      if (note) note.textContent = 'If the Garden does not appear here, open the Hoshi interface directly.';
    }, 12000);
    frame?.addEventListener('load', () => {
      window.clearTimeout(frameNoticeTimer);
      const note = experience.querySelector('.lumen-garden-frame-note');
      if (note) note.textContent = 'Hoshi Garden interface loaded · archive state is reported within Hoshi.';
    }, { once: true });

    const oldPrompt = $('prompt-input');
    if (oldPrompt) oldPrompt.setAttribute('aria-label', 'Ask Lumen about the Garden or begin an investigation');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
