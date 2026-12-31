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


  function validateBridgeSnapshot(snapshot) {
    if (!snapshot || snapshot.contract !== CONTRACT || snapshot.authority !== 'visualization_only') {
      throw new Error('Unsupported or unauthorised Garden scene projection.');
    }
    if (!snapshot.source || snapshot.source.system !== 'hoshi-engine' ||
        !['backend_live', 'standalone_cache'].includes(snapshot.source.mode)) {
      throw new Error('Garden source system or mode is missing or unsupported.');
    }
    if (!Array.isArray(snapshot.records) || snapshot.records.length > 10000) {
      throw new Error('Garden records must be a bounded array.');
    }
    const recordIds = new Set();
    for (const [index, record] of snapshot.records.entries()) {
      const ref = record && record.source_ref;
      if (!ref || ref.system !== 'hoshi-engine' || typeof ref.local_id !== 'string' ||
          !ref.local_id.trim() || ref.local_id.trim().length > 128) {
        throw new Error('Invalid Hoshi-local record reference at index ' + index + '.');
      }
      const id = ref.local_id.trim();
      if (recordIds.has(id)) throw new Error('Duplicate Hoshi-local record reference: ' + id);
      if (typeof record.label !== 'string' || typeof record.plot !== 'string' ||
          typeof record.lifecycle_stage !== 'string') {
        throw new Error('Incomplete Hoshi Garden record: ' + id);
      }
      recordIds.add(id);
    }
    const relationshipSource = snapshot.relationships;
    if (!relationshipSource || !['available', 'unavailable'].includes(relationshipSource.availability)) {
      throw new Error('Garden relationship availability must be explicit.');
    }
    if (relationshipSource.availability === 'unavailable') {
      if (relationshipSource.items !== null && relationshipSource.items !== undefined) {
        throw new Error('Unavailable relationships must not be represented as an empty or partial graph.');
      }
      return { recordIds, edges: [] };
    }
    if (!Array.isArray(relationshipSource.items) || relationshipSource.items.length > 50000) {
      throw new Error('Available Garden relationships must be a bounded array.');
    }
    const relationshipIds = new Set();
    for (const [index, edge] of relationshipSource.items.entries()) {
      if (!edge || typeof edge.relationship_id !== 'string' || !edge.relationship_id.trim() ||
          typeof edge.source_local_id !== 'string' || typeof edge.target_local_id !== 'string' ||
          !recordIds.has(edge.source_local_id) || !recordIds.has(edge.target_local_id) ||
          typeof edge.relation_type !== 'string' || !edge.relation_type.trim()) {
        throw new Error('Invalid Garden relationship or unresolved endpoint at index ' + index + '.');
      }
      const id = edge.relationship_id.trim();
      if (relationshipIds.has(id)) throw new Error('Duplicate Garden relationship identity: ' + id);
      if (edge.evidence_refs != null &&
          (!Array.isArray(edge.evidence_refs) || edge.evidence_refs.some(ref => typeof ref !== 'string'))) {
        throw new Error('Malformed evidence references on Garden relationship ' + id + '.');
      }
      relationshipIds.add(id);
    }
    return { recordIds, edges: relationshipSource.items };
  }

  function stableToken(value) {
    const token = Array.from(String(value)).map(character =>
      character.codePointAt(0).toString(16)
    ).join('-');
    return token || 'empty';
  }

  function buildLkiScene(snapshot, createdAt = new Date().toISOString()) {
    const validated = validateBridgeSnapshot(snapshot);
    const normalized = normalize(snapshot);
    const sourceTime = typeof snapshot.source.generated_at === 'string' &&
      Number.isFinite(Date.parse(snapshot.source.generated_at))
      ? new Date(snapshot.source.generated_at).toISOString()
      : null;
    const sceneCreatedAt = Number.isFinite(Date.parse(createdAt))
      ? new Date(createdAt).toISOString()
      : new Date().toISOString();
    const snapshotArtifactId = 'hoshi-engine:garden-snapshot:' + (sourceTime || 'unversioned');
    const provenance = [{
      artifact_id: snapshotArtifactId,
      role: 'other',
      artifact_kind: 'dataset',
      uri: null,
      version: sourceTime,
      notes: 'Read-only Hoshi Garden bridge snapshot. Mode: ' + normalized.sourceMode +
        '. Generated time is transport metadata, not a canonical archive revision.'
    }];
    const entities = [];
    const relations = [];
    const relationshipMetadata = [];
    const plotLabels = Array.from(new Set(normalized.records.map(record => record.plot))).sort();
    const plotEntityIds = new Map();
    const recordEntityIds = new Map();
    const recordArtifactIds = new Map();

    for (const plot of plotLabels) {
      const entityId = 'hoshi-plot:' + stableToken(plot);
      plotEntityIds.set(plot, entityId);
      entities.push({
        entity_id: entityId,
        entity_type: 'place',
        label: plot,
        description: 'A presentation grouping derived from the Hoshi Garden record shelfmark.',
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'Plot placement is organizational metadata, not a judgment about truth, quality, or importance.'
        },
        provenance_refs: [snapshotArtifactId],
        geometry: { representation: 'graph_node' },
        domain_data: { projection_role: 'plot_group', source_system: 'hoshi-engine' }
      });
    }

    for (const record of normalized.records) {
      const entityId = 'hoshi-record:' + stableToken(record.localId);
      const artifactId = 'hoshi-engine:record:' + record.localId;
      recordEntityIds.set(record.key, entityId);
      recordArtifactIds.set(record.key, artifactId);
      provenance.push({
        artifact_id: artifactId,
        role: 'research_artifact',
        artifact_kind: 'source_record',
        version: sourceTime,
        notes: 'Hoshi-local framework_id reference ' + record.localId +
          '. This is not asserted to be a canonical LKI record_id.'
      });
      entities.push({
        entity_id: entityId,
        entity_type: 'research_artifact',
        label: record.label,
        description: record.invariant,
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'The record is represented as supplied by Hoshi. Its presence and lifecycle label do not independently verify its contents.'
        },
        provenance_refs: [artifactId, snapshotArtifactId],
        geometry: { representation: 'graph_node' },
        domain_data: {
          source_ref: { system: record.sourceSystem, local_id: record.localId },
          source_local_identity_only: true,
          plot: record.plot,
          lifecycle_stage: record.stage,
          invariant: record.invariant
        }
      });
      relations.push({
        relation_id: 'hoshi-membership:' + stableToken(record.localId),
        relation_type: 'part_of',
        from_entity: entityId,
        to_entity: plotEntityIds.get(record.plot),
        directed: true,
        epistemic_status: 'inferred',
        provenance_refs: [artifactId, snapshotArtifactId]
      });
    }

    const relationTypeMap = {
      supports: 'supports',
      contradicts: 'contradicts',
      depends_on: 'depends_on',
      causal: 'causes',
      related: 'associated_with'
    };
    for (const edge of validated.edges) {
      const sourceKey = 'hoshi-engine:' + edge.source_local_id;
      const targetKey = 'hoshi-engine:' + edge.target_local_id;
      const sourceEntity = recordEntityIds.get(sourceKey);
      const targetEntity = recordEntityIds.get(targetKey);
      const edgeArtifactId = 'hoshi-engine:relationship:' + edge.relationship_id.trim();
      const reviewState = String(edge.review_state || 'unreviewed');
      const sourceType = String(edge.relation_type);
      provenance.push({
        artifact_id: edgeArtifactId,
        role: 'other',
        artifact_kind: 'other',
        version: sourceTime,
        notes: 'Hoshi relationship ' + edge.relationship_id + '; source type=' + sourceType +
          '; review state=' + reviewState + '; description=' + String(edge.description || '')
      });
      relations.push({
        relation_id: 'hoshi-edge:' + stableToken(edge.relationship_id),
        relation_type: relationTypeMap[sourceType] || 'other',
        from_entity: sourceEntity,
        to_entity: targetEntity,
        directed: true,
        epistemic_status: reviewState.toLowerCase() === 'disputed' ? 'disputed' : 'unknown',
        provenance_refs: [edgeArtifactId]
      });
      relationshipMetadata.push({
        scene_relation_id: 'hoshi-edge:' + stableToken(edge.relationship_id),
        source_relationship_id: edge.relationship_id,
        source_relation_type: sourceType,
        review_state: reviewState,
        description: String(edge.description || ''),
        evidence_refs: Array.isArray(edge.evidence_refs) ? edge.evidence_refs.slice() : [],
        provenance: edge.provenance && typeof edge.provenance === 'object' ? edge.provenance : {}
      });
    }

    const limitations = normalized.limitations.slice();
    limitations.push(
      'Hoshi framework_id values remain source-local references and are not canonical LKI record identities.',
      'Plot membership is a presentation projection derived from Hoshi shelfmark metadata.',
      'Unreviewed Hoshi relationship proposals are retained as unknown-status relations; their presence does not establish endorsement or truth.',
      'Growth-event history is not included in this bridge snapshot and no temporal replay is inferred.',
      'Tree anatomy and visual placement are renderer representations, not evidence or measures of importance.'
    );

    const scene = {
      schema_version: 'LKI_SCENE_V1',
      scene_id: 'HOSHI-GARDEN-' + (sourceTime || sceneCreatedAt).replace(/[^0-9]/g, ''),
      created_at: sceneCreatedAt,
      title: 'Hoshi Garden — Archive Projection',
      description: 'A read-only, provenance-preserving projection of Hoshi Garden records and explicit relationship proposals.',
      domain: 'lki_garden',
      reality_status: 'institutional_representation',
      spatial_reference: {
        coordinate_system: 'abstract_graph',
        units: 'renderer_layout_only',
        origin_description: 'Node placement and Plot grouping are presentation constructs, not physical or epistemic coordinates.'
      },
      temporal_model: {
        model: 'static',
        time_basis: 'source_time',
        time_origin: sourceTime,
        notes: 'This snapshot does not include the append-only growth-event history. Source time is not replay time.'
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
        adapter: 'lumen-hoshi-garden-scene-adapter/1.0.0',
        source_system: 'hoshi-engine',
        source_mode: normalized.sourceMode,
        source_generated_at: sourceTime,
        source_local_identity_only: true,
        relationship_availability: normalized.relationshipsAvailable ? 'available' : 'unavailable',
        relationship_metadata: relationshipMetadata,
        source_record_count: normalized.records.length
      }
    };
    validateLkiScene(scene);
    return scene;
  }

  function validateLkiScene(scene) {
    if (!scene || scene.schema_version !== 'LKI_SCENE_V1' ||
        scene.domain !== 'lki_garden' ||
        scene.reality_status !== 'institutional_representation' ||
        !Array.isArray(scene.entities) || !Array.isArray(scene.relations) ||
        !Array.isArray(scene.provenance) || !Array.isArray(scene.limitations)) {
      throw new Error('Invalid LKI Garden scene envelope.');
    }
    const entityIds = new Set();
    const artifactIds = new Set();
    const relationIds = new Set();
    for (const artifact of scene.provenance) {
      if (!artifact || typeof artifact.artifact_id !== 'string' ||
          !artifact.artifact_id.trim() || artifactIds.has(artifact.artifact_id)) {
        throw new Error('Invalid or duplicate LKI scene provenance identity.');
      }
      artifactIds.add(artifact.artifact_id);
    }
    if (!artifactIds.size) throw new Error('LKI scene provenance cannot be empty.');
    for (const entity of scene.entities) {
      if (!entity || typeof entity.entity_id !== 'string' || !entity.entity_id.trim() ||
          entityIds.has(entity.entity_id) || !Array.isArray(entity.provenance_refs) ||
          !entity.provenance_refs.length ||
          entity.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Invalid LKI scene entity identity or provenance.');
      }
      entityIds.add(entity.entity_id);
    }
    for (const relation of scene.relations) {
      if (!relation || typeof relation.relation_id !== 'string' || !relation.relation_id.trim() ||
          relationIds.has(relation.relation_id) ||
          !entityIds.has(relation.from_entity) || !entityIds.has(relation.to_entity) ||
          !Array.isArray(relation.provenance_refs) || !relation.provenance_refs.length ||
          relation.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Invalid LKI scene relation identity, endpoint, or provenance.');
      }
      relationIds.add(relation.relation_id);
    }
    if (!scene.presentation || !scene.presentation.scientific ||
        !scene.presentation.immersive ||
        scene.presentation.scientific.epistemic_overlay !== true ||
        scene.presentation.immersive.epistemic_overlay !== true ||
        scene.presentation.scientific.source_inspection !== true ||
        scene.presentation.immersive.source_inspection !== true ||
        scene.presentation.scientific.uncertainty_visible !== true ||
        scene.presentation.immersive.uncertainty_visible !== true) {
      throw new Error('LKI scene presentation profiles must preserve epistemic and source inspection.');
    }
    return true;
  }

  function normalizeLkiScene(scene) {
    validateLkiScene(scene);
    const entitiesById = new Map(scene.entities.map(entity => [entity.entity_id, entity]));
    const records = scene.entities.filter(entity => entity.entity_type === 'research_artifact').map(entity => {
      const data = entity.domain_data || {};
      const ref = data.source_ref;
      if (!ref || ref.system !== 'hoshi-engine' || typeof ref.local_id !== 'string' ||
          !ref.local_id.trim() || typeof data.plot !== 'string') {
        throw new Error('LKI Garden record is missing its Hoshi-local source reference or Plot metadata.');
      }
      return {
        key: ref.system + ':' + ref.local_id,
        sourceSystem: ref.system,
        localId: ref.local_id,
        label: entity.label,
        plot: data.plot,
        stage: String(data.lifecycle_stage || 'unknown'),
        invariant: String(data.invariant || entity.description || '')
      };
    });
    const keyByEntity = new Map(records.map(record => [
      'hoshi-record:' + stableToken(record.localId), record.key
    ]));
    const metadata = Array.isArray(scene.domain_data?.relationship_metadata)
      ? scene.domain_data.relationship_metadata : [];
    const metadataByRelation = new Map(metadata.map(item => [item.scene_relation_id, item]));
    const relationships = [];
    for (const relation of scene.relations) {
      const item = metadataByRelation.get(relation.relation_id);
      if (!item) continue;
      const source = keyByEntity.get(relation.from_entity);
      const target = keyByEntity.get(relation.to_entity);
      if (!source || !target) throw new Error('LKI Garden relationship cannot resolve to source-local records.');
      relationships.push({
        id: String(item.source_relationship_id || ''),
        source,
        target,
        type: String(item.source_relation_type || 'related'),
        description: String(item.description || ''),
        reviewState: String(item.review_state || 'unreviewed'),
        evidenceRefs: Array.isArray(item.evidence_refs) ? item.evidence_refs.filter(value => typeof value === 'string') : []
      });
    }
    return {
      sourceMode: scene.domain_data.source_mode,
      generatedAt: String(scene.domain_data.source_generated_at || ''),
      records,
      relationshipsAvailable: scene.domain_data.relationship_availability === 'available',
      relationships,
      limitations: scene.limitations.map(String)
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
        state.scene = normalizeLkiScene(buildLkiScene(snapshot));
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
  window.LumenGardenScene = { mount, normalize, buildLkiScene, validateBridgeSnapshot, validateLkiScene, normalizeLkiScene };
})();
