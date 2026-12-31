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
  function normalizeTransport(snapshot) {
    if (!snapshot || snapshot.contract !== CONTRACT || snapshot.authority !== 'visualization_only') {
      throw new Error('Unsupported or unauthorised Garden scene projection.');
    }
    if (!snapshot.source || !['backend_live', 'standalone_cache'].includes(snapshot.source.mode)) {
      throw new Error('Garden source mode is missing or unsupported.');
    }
    if (!Array.isArray(snapshot.records)) throw new Error('Garden records must be an array.');
    if (snapshot.source.system !== 'hoshi-engine') {
      throw new Error('Garden source system is not the expected Hoshi engine.');
    }
    if (!Array.isArray(snapshot.limitations) ||
        snapshot.limitations.some(item => typeof item !== 'string')) {
      throw new Error('Garden snapshot limitations are missing or malformed.');
    }
    const records = [];
    const ids = new Set();
    snapshot.records.forEach((record, index) => {
      const ref = record && record.source_ref;
      if (!ref || ref.system !== snapshot.source.system ||
          typeof ref.local_id !== 'string' || !ref.local_id.trim()) {
        throw new Error('Garden record ' + index + ' has no valid Hoshi-local source reference.');
      }
      const key = ref.system + ':' + ref.local_id.trim();
      if (ids.has(key)) throw new Error('Duplicate Hoshi Garden source identity: ' + key);
      ids.add(key);
      if (record.label != null && typeof record.label !== 'string') {
        throw new Error('Garden record label is malformed: ' + key);
      }
      if (record.plot != null && typeof record.plot !== 'string') {
        throw new Error('Garden record Plot shelfmark is malformed: ' + key);
      }
      if (record.lifecycle_stage != null && typeof record.lifecycle_stage !== 'string') {
        throw new Error('Garden record lifecycle stage is malformed: ' + key);
      }
      if (record.invariant != null && typeof record.invariant !== 'string') {
        throw new Error('Garden record invariant is malformed: ' + key);
      }
      records.push({
        key, sourceSystem: ref.system, localId: ref.local_id.trim(),
        label: String(record.label || ref.local_id).slice(0, 500),
        plot: String(record.plot || 'Plot not specified').slice(0, 500),
        stage: String(record.lifecycle_stage || 'unknown').slice(0, 80),
        invariant: String(record.invariant || '').slice(0, 2000)
      });
    });

    const relationshipSource = snapshot.relationships;
    if (!relationshipSource || !['available', 'unavailable'].includes(relationshipSource.availability)) {
      throw new Error('Garden relationship availability is missing or unsupported.');
    }
    const relationshipsAvailable = relationshipSource.availability === 'available';
    if (relationshipsAvailable && !Array.isArray(relationshipSource.items)) {
      throw new Error('Garden relationship data is marked available but contains no item array.');
    }
    if (!relationshipsAvailable && relationshipSource.items != null) {
      throw new Error('Unavailable Garden relationship data must not contain an item list.');
    }
    const relationshipIds = new Set();
    const relationships = relationshipsAvailable ? relationshipSource.items.map((edge, index) => {
      if (!edge || typeof edge.relationship_id !== 'string' || !edge.relationship_id.trim() ||
          typeof edge.source_local_id !== 'string' || typeof edge.target_local_id !== 'string' ||
          typeof edge.relation_type !== 'string' || !edge.relation_type.trim() ||
          typeof edge.review_state !== 'string' || !edge.review_state.trim()) {
        throw new Error('Malformed Hoshi Garden relationship at index ' + index + '.');
      }
      const id = edge.relationship_id.trim();
      if (relationshipIds.has(id)) throw new Error('Duplicate Hoshi relationship identity: ' + id);
      relationshipIds.add(id);
      const source = snapshot.source.system + ':' + edge.source_local_id;
      const target = snapshot.source.system + ':' + edge.target_local_id;
      if (!ids.has(source) || !ids.has(target) || source === target) {
        throw new Error('Hoshi relationship has an unresolved or invalid endpoint: ' + id);
      }
      if (edge.evidence_refs != null &&
          (!Array.isArray(edge.evidence_refs) || edge.evidence_refs.some(ref => typeof ref !== 'string'))) {
        throw new Error('Malformed evidence references on Hoshi relationship: ' + id);
      }
      if (edge.provenance != null &&
          (!edge.provenance || typeof edge.provenance !== 'object' || Array.isArray(edge.provenance))) {
        throw new Error('Malformed provenance metadata on Hoshi relationship: ' + id);
      }
      return {
        id,
        source,
        target,
        type: edge.relation_type.trim(),
        description: String(edge.description || '').slice(0, 2000),
        reviewState: edge.review_state.trim(),
        evidenceRefs: Array.isArray(edge.evidence_refs) ? edge.evidence_refs : [],
        provenance: edge.provenance || {}
      };
    }) : [];
    return {
      sourceSystem: snapshot.source.system,
      sourceMode: snapshot.source.mode,
      generatedAt: String(snapshot.source.generated_at || ''),
      records, relationshipsAvailable, relationships,
      limitations: Array.isArray(snapshot.limitations) ? snapshot.limitations.map(String) : []
    };
  }

  function validateLkiScene(scene) {
    if (!scene || scene.schema_version !== 'LKI_SCENE_V1' ||
        scene.domain !== 'lki_garden' ||
        scene.reality_status !== 'institutional_representation' ||
        !Array.isArray(scene.entities) || !Array.isArray(scene.relations) ||
        !Array.isArray(scene.provenance)) {
      throw new Error('Garden adapter did not produce an LKI_SCENE_V1 envelope.');
    }
    const entityIds = new Set(scene.entities.map(entity => entity.entity_id));
    const artifactIds = new Set(scene.provenance.map(item => item.artifact_id));
    if (entityIds.size !== scene.entities.length || artifactIds.size !== scene.provenance.length) {
      throw new Error('Garden scene contains duplicate entity or provenance identities.');
    }
    for (const entity of scene.entities) {
      if (!Array.isArray(entity.provenance_refs) || !entity.provenance_refs.length ||
          entity.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Garden scene entity has unresolved provenance: ' + entity.entity_id);
      }
    }
    for (const relation of scene.relations) {
      if (!entityIds.has(relation.from_entity) || !entityIds.has(relation.to_entity) ||
          !Array.isArray(relation.provenance_refs) || !relation.provenance_refs.length ||
          relation.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Garden scene relation has unresolved endpoints or provenance.');
      }
    }
    return true;
  }

  function buildLkiScene(snapshot, transport) {
    const snapshotRef = 'hoshi-garden-bridge:' + CONTRACT;
    const pageUrl = 'https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html';
    const provenance = [{
      artifact_id: snapshotRef,
      role: 'other',
      artifact_kind: 'dataset',
      uri: pageUrl,
      version: CONTRACT,
      notes: 'Read-only Hoshi Garden bridge snapshot. Authority is visualization_only.'
    }];
    const entities = [];
    const relations = [];
    const plotNames = Array.from(new Set(transport.records.map(record => record.plot))).sort();
    const plotIds = new Map();

    plotNames.forEach((plot, index) => {
      const plotId = 'hoshi-plot-' + index;
      plotIds.set(plot, plotId);
      entities.push({
        entity_id: plotId,
        entity_type: 'place',
        label: plot,
        description: 'Plot shelfmark supplied by the Hoshi Garden source.',
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'Plot placement is source-owned organizational metadata, not an assessment of truth, evidence quality, or approval.'
        },
        provenance_refs: [snapshotRef],
        geometry: { representation: 'graph_node' },
        domain_data: { source_system: 'hoshi-engine', plot_shelfmark: plot }
      });
    });

    const recordEntityIds = new Map();
    transport.records.forEach((record, index) => {
      const entityId = 'hoshi-record-' + index;
      const artifactId = 'hoshi-record:' + record.sourceSystem + ':' + record.localId;
      recordEntityIds.set(record.key, entityId);
      provenance.push({
        artifact_id: artifactId,
        role: 'other',
        artifact_kind: 'source_record',
        uri: pageUrl,
        version: transport.generatedAt,
        notes: 'Hoshi-local source reference. This identifier is not asserted to be a canonical LKI record identity.'
      });
      entities.push({
        entity_id: entityId,
        entity_type: 'research_artifact',
        label: record.label,
        description: record.invariant,
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'This is a source record in Hoshi. Its presence and lifecycle stage do not independently establish the truth or evidentiary quality of its contents.'
        },
        provenance_refs: [artifactId],
        geometry: { representation: 'graph_node' },
        domain_data: {
          source_system: record.sourceSystem,
          source_local_id: record.localId,
          source_key: record.key,
          plot_shelfmark: record.plot,
          lifecycle_stage: record.stage,
          invariant: record.invariant
        }
      });
      relations.push({
        relation_id: 'hoshi-membership-' + index,
        relation_type: 'part_of',
        from_entity: entityId,
        to_entity: plotIds.get(record.plot),
        directed: true,
        epistemic_status: 'documented',
        provenance_refs: [artifactId]
      });
    });

    transport.relationships.forEach((edge, index) => {
      const artifactId = 'hoshi-relationship:' + edge.id;
      const sourceEntity = recordEntityIds.get(edge.source);
      const targetEntity = recordEntityIds.get(edge.target);
      if (!sourceEntity || !targetEntity || sourceEntity === targetEntity) {
        throw new Error('Hoshi relationship has an unresolved or invalid endpoint: ' + edge.id);
      }
      provenance.push({
        artifact_id: artifactId,
        role: 'other',
        artifact_kind: 'other',
        uri: pageUrl,
        version: transport.generatedAt,
        notes: 'Hoshi relationship record. Its review state is preserved; this adapter does not accept, verify, or promote the edge.'
      });
      const relationshipEntityId = 'hoshi-relationship-' + index;
      entities.push({
        entity_id: relationshipEntityId,
        entity_type: 'relationship_anchor',
        label: edge.type + ' · ' + edge.id,
        description: edge.description,
        epistemic_status: 'unknown',
        uncertainty: {
          level: 'not_assessed',
          description: 'The source relationship is represented as recorded metadata. Its semantic validity and review state are not independently adjudicated by this renderer.'
        },
        provenance_refs: [artifactId],
        geometry: { representation: 'graph_node' },
        domain_data: {
          source_relationship_id: edge.id,
          source_relation_type: edge.type,
          review_state: edge.reviewState,
          evidence_refs: edge.evidenceRefs,
          provenance: edge.provenance,
          source_key: edge.source,
          target_key: edge.target
        }
      });
      relations.push({
        relation_id: 'hoshi-rel-source-' + index,
        relation_type: 'associated_with',
        from_entity: relationshipEntityId,
        to_entity: sourceEntity,
        directed: false,
        epistemic_status: 'unknown',
        provenance_refs: [artifactId]
      });
      relations.push({
        relation_id: 'hoshi-rel-target-' + index,
        relation_type: 'associated_with',
        from_entity: relationshipEntityId,
        to_entity: targetEntity,
        directed: false,
        epistemic_status: 'unknown',
        provenance_refs: [artifactId]
      });
    });

    const generatedAt = transport.generatedAt || null;
    const limitations = transport.limitations.slice();
    limitations.push(
      'Hoshi framework identifiers remain source-local references and are not canonical LKI record identities.',
      'Garden lifecycle stages are organizational labels, not epistemic confidence or institutional review.',
      'Hoshi relationship review states are preserved verbatim; this projection does not accept or verify relationships.',
      'The current bridge does not transport append-only growth history; no temporal development is inferred.'
    );
    if (transport.sourceMode === 'standalone_cache') {
      limitations.push('Standalone cache mode is not proof of live SQLite archive connectivity.');
    }
    if (!transport.relationshipsAvailable) {
      limitations.push('Relationship data is unavailable in this snapshot; this is not evidence that no relationships exist.');
    }

    const scene = {
      schema_version: 'LKI_SCENE_V1',
      scene_id: 'HOSHI-GARDEN-' + (generatedAt || new Date().toISOString()).replace(/[^0-9]/g, '').slice(0, 14),
      created_at: new Date().toISOString(),
      title: 'Hoshi Garden · ' + transport.sourceMode,
      description: 'Read-only LKI scene projection of source-owned Hoshi Garden records and explicit relationships.',
      domain: 'lki_garden',
      reality_status: 'institutional_representation',
      spatial_reference: {
        coordinate_system: 'abstract_graph',
        units: 'renderer_layout_only',
        origin_description: 'Node placement is presentation-only and does not represent physical or epistemic coordinates.'
      },
      temporal_model: {
        model: 'static',
        time_basis: 'presentation_time',
        time_origin: generatedAt,
        notes: 'This bridge snapshot does not yet include append-only Garden growth events or a record-history timeline.'
      },
      entities,
      relations,
      provenance,
      limitations,
      presentation: {
        scientific: {
          enabled: true,
          epistemic_overlay: true,
          source_inspection: true,
          uncertainty_visible: true,
          data_overlay: true,
          annotation_level: 'detailed'
        },
        immersive: {
          enabled: true,
          epistemic_overlay: true,
          source_inspection: true,
          uncertainty_visible: true,
          visual_style: 'ecological_archive',
          annotation_level: 'standard'
        }
      },
      domain_data: {
        adapter: 'lki-hoshi-bridge-adapter/1.0.0',
        source_mode: transport.sourceMode,
        generated_at: generatedAt,
        source_record_count: transport.records.length,
        relationship_data_available: transport.relationshipsAvailable,
        source_contract: CONTRACT,
        source_authority: snapshot.authority
      }
    };
    validateLkiScene(scene);
    return scene;
  }

  function normalize(snapshot) {
    const transport = normalizeTransport(snapshot);
    const lkiScene = buildLkiScene(snapshot, transport);
    const records = lkiScene.entities
      .filter(entity => entity.entity_type === 'research_artifact')
      .map(entity => ({
        key: entity.domain_data.source_key,
        sourceSystem: entity.domain_data.source_system,
        localId: entity.domain_data.source_local_id,
        label: entity.label,
        plot: entity.domain_data.plot_shelfmark,
        stage: entity.domain_data.lifecycle_stage,
        invariant: entity.domain_data.invariant
      }));
    const relationships = lkiScene.entities
      .filter(entity => entity.entity_type === 'relationship_anchor')
      .map(entity => {
        const source = lkiScene.relations.find(relation =>
          relation.from_entity === entity.entity_id &&
          lkiScene.entities.find(item => item.entity_id === relation.to_entity)?.entity_type === 'research_artifact'
        );
        const target = lkiScene.relations.find(relation =>
          relation.from_entity === entity.entity_id &&
          source && relation.to_entity !== source.to_entity
        );
        return {
          id: entity.domain_data.source_relationship_id,
          source: source?.to_entity ? lkiScene.entities.find(item => item.entity_id === source.to_entity)?.domain_data.source_key : '',
          target: target?.to_entity ? lkiScene.entities.find(item => item.entity_id === target.to_entity)?.domain_data.source_key : '',
          type: entity.domain_data.source_relation_type,
          description: entity.description,
          reviewState: entity.domain_data.review_state,
          evidenceRefs: entity.domain_data.evidence_refs,
          provenance: entity.domain_data.provenance
        };
      });
    return {
      sourceMode: transport.sourceMode,
      generatedAt: transport.generatedAt,
      records,
      relationshipsAvailable: transport.relationshipsAvailable,
      relationships,
      limitations: lkiScene.limitations,
      lkiScene
    };
  }

  function mount(root, options = {}) {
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
      '<div class="lumen-scene-section-title">RECORDS IN THIS VIEW</div><div id="lumen-scene-record-list" class="lumen-scene-record-list"></div></section>',
      '<aside class="lumen-scene-inspector" aria-label="Selected Garden record" aria-live="polite">',
      '<div class="lumen-scene-section-title">RECORD INSPECTOR</div><div id="lumen-scene-inspector-content" class="lumen-scene-inspector-content">',
      '<p>Select a Tree to inspect its source reference and recorded details.</p></div></aside></div>',
      '<p class="lumen-scene-footnote">The Garden is a navigable view of source records. Tree glyphs are symbolic markers, not claims that every Root, Trunk, Branch, or Blossom is independently represented. Placement and lifecycle labels do not establish truth, evidence quality, or institutional approval.</p>',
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
      if (links.length) {
        inspector.appendChild(el('h4', { className: 'lumen-scene-inspector-subtitle' }, 'MYCELIUM REFERENCES'));
        links.forEach(edge => {
          const item = el('section', { className: 'lumen-scene-relationship-detail' });
          item.appendChild(el('strong', {}, edge.type));
          item.appendChild(el('small', {}, 'Review state: ' + edge.reviewState));
          if (edge.description) item.appendChild(el('p', {}, edge.description));
          item.appendChild(el('small', {}, 'Evidence references: ' + (edge.evidenceRefs.length ? edge.evidenceRefs.join(', ') : 'None supplied')));
          item.appendChild(el('p', { className: 'lumen-scene-caveat' }, 'A stored relationship is a navigational assertion, not independent proof that the relationship is valid.'));
          inspector.appendChild(item);
        });
      }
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
        source.textContent = state.scene.sourceMode === 'backend_live' ? 'Live Hoshi backend' : 'Standalone Hoshi cache';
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
    function setLoading(message = 'Requesting a read-only Garden snapshot from Hoshi.') {
      source.textContent = 'Connecting to Hoshi archive…';
      status.textContent = message;
    }
    function setUnavailable(message) {
      source.textContent = 'Garden source unavailable';
      status.textContent = message || 'The Hoshi source has not provided a readable Garden snapshot.';
      if (typeof options.onRetry === 'function') {
        const retry = el('button', { type: 'button', className: 'lumen-scene-retry' }, 'Retry connection');
        retry.addEventListener('click', () => options.onRetry());
        status.appendChild(document.createTextNode(' '));
        status.appendChild(retry);
      }
      canvas.setAttribute('viewBox', '0 0 1200 360');
      canvas.replaceChildren(svg('text', { x: 600, y: 170, 'text-anchor': 'middle', fill: '#a7b8aa', 'font-size': 16 }, 'Open the full Hoshi Garden to explore its standalone interface.'));
      list.replaceChildren(el('p', { className: 'lumen-scene-empty' }, 'No source records received.'));
      inspector.replaceChildren(el('p', {}, 'The native scene will appear when a supported Hoshi snapshot is available.'));
      myceliumButton.disabled = true;
    }
    return { setSnapshot, setUnavailable, setLoading };
  }
  window.LumenGardenScene = { mount, normalize, toLkiScene: (snapshot) => normalize(snapshot).lkiScene, validateLkiScene };
})();
