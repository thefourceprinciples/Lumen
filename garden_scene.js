/* Native Garden scene renderer for Lumen.
   Consumes HOSHI_GARDEN_SCENE_BRIDGE_V1 as a read-only projection.
   Scene-local keys never become canonical institutional record identities. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const CONTRACT = 'HOSHI_GARDEN_SCENE_BRIDGE_V1';

  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'className') node.className = value;
      else node.setAttribute(key, String(value));
    });
    if (text !== '') node.textContent = text;
    return node;
  }
  function svg(tag, attrs = {}, text = '') {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== '') node.textContent = text;
    return node;
  }
  function normalize(snapshot) {
    if (!snapshot || snapshot.contract !== CONTRACT || snapshot.authority !== 'visualization_only') {
      throw new Error('Unsupported or unauthorised Garden scene projection.');
    }
    if (!snapshot.source || !['backend_live', 'standalone_cache'].includes(snapshot.source.mode)) {
      throw new Error('Garden source mode is missing or unsupported.');
    }
    if (!Array.isArray(snapshot.records)) throw new Error('Garden records must be an array.');
    const records = [];
    const ids = new Set();
    snapshot.records.forEach(record => {
      const ref = record && record.source_ref;
      if (!ref || typeof ref.system !== 'string' || typeof ref.local_id !== 'string' || !ref.local_id.trim()) return;
      const key = ref.system + ':' + ref.local_id.trim();
      if (ids.has(key)) return;
      ids.add(key);
      records.push({
        key, sourceSystem: ref.system, localId: ref.local_id.trim(),
        label: String(record.label || ref.local_id).slice(0, 500),
        plot: String(record.plot || 'Plot not specified').slice(0, 500),
        stage: String(record.lifecycle_stage || 'unknown').slice(0, 80),
        invariant: String(record.invariant || '').slice(0, 2000)
      });
    });
    const relationshipSource = snapshot.relationships || {};
    const relationshipsAvailable = relationshipSource.availability === 'available' && Array.isArray(relationshipSource.items);
    const relationships = relationshipsAvailable ? relationshipSource.items.filter(edge =>
      edge && typeof edge.source_local_id === 'string' && typeof edge.target_local_id === 'string' &&
      ids.has('hoshi-engine:' + edge.source_local_id) && ids.has('hoshi-engine:' + edge.target_local_id)
    ).map(edge => ({
      id: String(edge.relationship_id || ''),
      source: 'hoshi-engine:' + edge.source_local_id,
      target: 'hoshi-engine:' + edge.target_local_id,
      type: String(edge.relation_type || 'related'),
      description: String(edge.description || ''),
      reviewState: String(edge.review_state || 'unreviewed'),
      evidenceRefs: Array.isArray(edge.evidence_refs) ? edge.evidence_refs.filter(x => typeof x === 'string') : []
    })) : [];
    return {
      sourceMode: snapshot.source.mode,
      generatedAt: String(snapshot.source.generated_at || ''),
      records, relationshipsAvailable, relationships,
      limitations: Array.isArray(snapshot.limitations) ? snapshot.limitations.map(String) : []
    };
  }

  function mount(root) {
    if (!root) return null;
    root.innerHTML = [
      '<section class="lumen-scene-shell" aria-label="Native Garden visualization">',
      '<div class="lumen-scene-toolbar"><div class="lumen-scene-toolbar-copy">',
      '<strong>THE LIVING GARDEN</strong><span id="lumen-scene-source">Waiting for Hoshi archive…</span></div>',
      '<div class="lumen-scene-controls"><label class="lumen-scene-search-label" for="lumen-scene-search">Find a Tree</label>',
      '<input id="lumen-scene-search" type="search" placeholder="Search subjects or record IDs…" autocomplete="off" />',
      '<div class="lumen-scene-view-switch" role="group" aria-label="Garden view">',
      '<button type="button" data-scene-view="canopy" aria-pressed="true">Canopy</button>',
      '<button type="button" data-scene-view="mycelium" aria-pressed="false" disabled>Mycelium</button>',
      '</div></div></div>',
      '<div class="lumen-scene-status" id="lumen-scene-status" role="status" aria-live="polite">Connecting to the Hoshi Garden source.</div>',
      '<div class="lumen-scene-viewport" id="lumen-scene-viewport">',
      '<svg id="lumen-scene-svg" viewBox="0 0 1200 360" role="img" aria-label="Garden plots and knowledge trees">',
      '<text x="600" y="170" text-anchor="middle" fill="#a7b8aa" font-size="16">Waiting for the Garden archive…</text></svg></div>',
      '<div class="lumen-scene-lower"><section class="lumen-scene-records" aria-label="Garden records">',
      '<div class="lumen-scene-section-title">TREES IN THIS VIEW</div><div id="lumen-scene-record-list" class="lumen-scene-record-list"></div></section>',
      '<aside class="lumen-scene-inspector" aria-label="Selected Garden record" aria-live="polite">',
      '<div class="lumen-scene-section-title">TREE INSPECTOR</div><div id="lumen-scene-inspector-content" class="lumen-scene-inspector-content">',
      '<p>Select a Tree to inspect its source reference and recorded details.</p></div></aside></div>',
      '<p class="lumen-scene-footnote">The Garden is a navigable view of source records. Placement and lifecycle labels do not establish truth, evidence quality, or institutional approval.</p>',
      '</section>'
    ].join('');

    const state = { scene: null, query: '', view: 'canopy', selected: null };
    const source = root.querySelector('#lumen-scene-source');
    const status = root.querySelector('#lumen-scene-status');
    const canvas = root.querySelector('#lumen-scene-svg');
    const list = root.querySelector('#lumen-scene-record-list');
    const inspector = root.querySelector('#lumen-scene-inspector-content');
    const myceliumButton = root.querySelector('[data-scene-view="mycelium"]');

    function visibleRecords() {
      if (!state.scene) return [];
      const q = state.query.toLowerCase();
      return state.scene.records.filter(record =>
        !q || [record.label, record.localId, record.plot, record.invariant].join(' ').toLowerCase().includes(q)
      );
    }
    function selectRecord(key) {
      state.selected = key;
      const record = state.scene && state.scene.records.find(item => item.key === key);
      inspector.replaceChildren();
      if (!record) {
        inspector.appendChild(el('p', {}, 'Select a Tree to inspect its source reference and recorded details.'));
        render();
        return;
      }
      inspector.appendChild(el('h3', {}, record.label));
      inspector.appendChild(el('p', { className: 'lumen-scene-local-ref' }, record.sourceSystem + ' · ' + record.localId));
      const dl = el('dl', { className: 'lumen-scene-details' });
      [['Plot', record.plot], ['Garden stage', record.stage], ['Invariant / description', record.invariant || 'Not supplied']].forEach(([label, value]) => {
        dl.appendChild(el('dt', {}, label));
        dl.appendChild(el('dd', {}, value));
      });
      inspector.appendChild(dl);
      inspector.appendChild(el('p', { className: 'lumen-scene-caveat' }, 'This is a Hoshi-local source reference, not an asserted LKI record identity. The Garden stage is organizational metadata only.'));
      const links = state.scene.relationships.filter(edge => edge.source === key || edge.target === key);
      inspector.appendChild(el('p', { className: 'lumen-scene-local-ref' }, links.length + ' explicit relationship(s) in the available source snapshot.'));
      render();
    }
    function render() {
      if (!state.scene) return;
      const records = visibleRecords();
      const plots = new Map();
      records.forEach(record => {
        if (!plots.has(record.plot)) plots.set(record.plot, []);
        plots.get(record.plot).push(record);
      });
      const groups = Array.from(plots.entries());
      const columns = Math.max(1, Math.min(3, groups.length));
      const rows = Math.max(1, Math.ceil(groups.length / columns));
      const groupWidth = 1160 / columns;
      const groupHeight = 145 + Math.max(1, ...groups.map(([, items]) => Math.ceil(items.length / 3))) * 104;
      const height = Math.max(360, rows * groupHeight + 30);
      canvas.setAttribute('viewBox', '0 0 1200 ' + height);
      canvas.setAttribute('height', String(height));
      canvas.replaceChildren();
      const positions = new Map();
      groups.forEach(([plot, items], groupIndex) => {
        const col = groupIndex % columns;
        const row = Math.floor(groupIndex / columns);
        const gx = 18 + col * groupWidth;
        const gy = 15 + row * groupHeight;
        canvas.appendChild(svg('rect', { x: gx, y: gy, width: groupWidth - 16, height: groupHeight - 12, rx: 16, class: 'lumen-scene-plot' }));
        canvas.appendChild(svg('text', { x: gx + 18, y: gy + 28, class: 'lumen-scene-plot-label' }, plot));
        items.forEach((record, index) => {
          positions.set(record.key, {
            x: gx + 80 + (index % 3) * ((groupWidth - 170) / 2),
            y: gy + 88 + Math.floor(index / 3) * 104
          });
        });
      });
      if (state.view === 'mycelium' && state.scene.relationshipsAvailable) {
        state.scene.relationships.forEach(edge => {
          const a = positions.get(edge.source);
          const b = positions.get(edge.target);
          if (!a || !b) return;
          const proposed = ['unreviewed', 'proposed'].includes(edge.reviewState.toLowerCase());
          canvas.appendChild(svg('path', {
            d: 'M ' + a.x + ' ' + (a.y + 12) + ' Q ' + ((a.x + b.x) / 2) + ' ' + (Math.min(a.y, b.y) - 28) + ' ' + b.x + ' ' + (b.y + 12),
            class: proposed ? 'lumen-scene-edge lumen-scene-edge-proposed' : 'lumen-scene-edge'
          }));
        });
      }
      records.forEach(record => {
        const pos = positions.get(record.key);
        const group = svg('g', {
          class: state.selected === record.key ? 'lumen-scene-tree lumen-scene-tree-selected' : 'lumen-scene-tree',
          tabindex: 0, role: 'button',
          'aria-label': record.label + ', ' + record.localId + ', ' + record.stage
        });
        group.appendChild(svg('line', { x1: pos.x, y1: pos.y + 18, x2: pos.x, y2: pos.y + 48, class: 'lumen-scene-trunk' }));
        group.appendChild(svg('path', { d: 'M ' + pos.x + ' ' + (pos.y + 48) + ' q -10 8 -19 11 M ' + pos.x + ' ' + (pos.y + 48) + ' q 10 8 19 11', class: 'lumen-scene-roots' }));
        group.appendChild(svg('circle', { cx: pos.x, cy: pos.y + 10, r: 18, class: 'lumen-scene-canopy' }));
        group.appendChild(svg('circle', { cx: pos.x - 10, cy: pos.y + 14, r: 8, class: 'lumen-scene-leaf' }));
        group.appendChild(svg('circle', { cx: pos.x + 10, cy: pos.y + 14, r: 8, class: 'lumen-scene-leaf' }));
        group.appendChild(svg('text', { x: pos.x, y: pos.y + 76, class: 'lumen-scene-tree-label' }, record.label.slice(0, 26)));
        group.appendChild(svg('text', { x: pos.x, y: pos.y + 91, class: 'lumen-scene-tree-stage' }, record.stage + ' · ' + record.localId));
        group.addEventListener('click', () => selectRecord(record.key));
        group.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selectRecord(record.key);
          }
        });
        canvas.appendChild(group);
      });
      list.replaceChildren();
      records.forEach(record => {
        const button = el('button', { type: 'button', className: state.selected === record.key ? 'lumen-scene-record lumen-scene-record-selected' : 'lumen-scene-record' });
        button.appendChild(el('strong', {}, record.label));
        button.appendChild(el('small', {}, record.localId + ' · ' + record.stage));
        button.addEventListener('click', () => selectRecord(record.key));
        list.appendChild(button);
      });
      if (!records.length) list.appendChild(el('p', { className: 'lumen-scene-empty' }, 'No records match this search.'));
      if (state.selected && !records.some(record => record.key === state.selected)) selectRecord(null);
    }

    root.querySelector('#lumen-scene-search').addEventListener('input', event => {
      state.query = event.target.value || '';
      render();
    });
    root.querySelectorAll('[data-scene-view]').forEach(button => button.addEventListener('click', () => {
      if (button.disabled) return;
      state.view = button.dataset.sceneView;
      root.querySelectorAll('[data-scene-view]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      render();
    }));
    function setSnapshot(snapshot) {
      try {
        state.scene = normalize(snapshot);
        source.textContent = state.scene.sourceMode === 'backend_live' ? 'Live Hoshi backend' : 'Standalone archive cache';
        status.textContent = state.scene.records.length + ' source record(s) · ' +
          (state.scene.relationshipsAvailable ? state.scene.relationships.length + ' explicit relationship(s) available' : 'relationship data unavailable in this session');
        myceliumButton.disabled = !state.scene.relationshipsAvailable;
        if (!state.scene.relationshipsAvailable && state.view === 'mycelium') state.view = 'canopy';
        state.selected = state.scene.records[0]?.key || null;
        inspector.replaceChildren();
        if (state.selected) selectRecord(state.selected);
        else inspector.appendChild(el('p', {}, 'The Hoshi source returned no Garden records.'));
        render();
        return true;
      } catch (error) {
        setUnavailable(error.message);
        return false;
      }
    }
    function setUnavailable(message) {
      source.textContent = 'Garden source unavailable';
      status.textContent = message || 'The Hoshi source has not provided a readable Garden snapshot.';
      canvas.setAttribute('viewBox', '0 0 1200 360');
      canvas.replaceChildren(svg('text', { x: 600, y: 170, 'text-anchor': 'middle', fill: '#a7b8aa', 'font-size': 16 }, 'Open the full Hoshi Garden to explore its standalone interface.'));
      list.replaceChildren(el('p', { className: 'lumen-scene-empty' }, 'No source records received.'));
      inspector.replaceChildren(el('p', {}, 'The native scene will appear when a supported Hoshi snapshot is available.'));
      myceliumButton.disabled = true;
    }
    return { setSnapshot, setUnavailable };
  }
  window.LumenGardenScene = { mount, normalize };
})();
