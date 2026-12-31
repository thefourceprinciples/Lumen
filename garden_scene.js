/* LKI Visual Observatory — Hoshi Garden scene adapter and read-only renderer.
   Source: Hoshi's published Almanac snapshot. This is a derived view, not a
   canonical archive, evidence verifier, or mutation interface. */
(() => {
  'use strict';

  const DATA_URL = 'https://thefourceprinciples.github.io/hoshi-engine/data/almanac.json';
  const DATA_ARTIFACT = 'hoshi-almanac-json';
  const MAPPING_ARTIFACT = 'hoshi-garden-mapping';
  const MAPPING_URL = 'https://github.com/thefourceprinciples/hoshi-engine/blob/main/hoshi/garden.py';
  const PLOT_NAMES = {
    'ZONE-200': 'Research & Models',
    'ZONE-300': 'Governance & Market'
  };

  const text = value => String(value == null ? '' : value);
  const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const nonEmpty = value => typeof value === 'string' && value.trim().length > 0;
  const safeDate = value => {
    if (!nonEmpty(value) || !Number.isFinite(Date.parse(value))) return null;
    return new Date(value).toISOString();
  };

  function plotForSource(source) {
    const normalized = text(source || 'hoshi-autonomous').toLowerCase();
    return normalized.includes('civic') || normalized.includes('brownfield')
      ? 'ZONE-300'
      : 'ZONE-200';
  }

  function validateAlmanac(payload) {
    if (!isObject(payload) || !Array.isArray(payload.entries)) {
      throw new Error('The Hoshi Almanac snapshot has no entries array.');
    }
    if (payload.entries.length > 10000) {
      throw new Error('The Hoshi Almanac snapshot exceeds the supported record limit.');
    }
    const seen = new Set();
    for (const [index, entry] of payload.entries.entries()) {
      if (!isObject(entry) || !nonEmpty(entry.id) || !nonEmpty(entry.topic) ||
          !nonEmpty(entry.status) || typeof entry.synthesis !== 'string') {
        throw new Error('Invalid Hoshi Almanac record at index ' + index + '. No partial scene was rendered.');
      }
      const id = entry.id.trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9._:-]{0,127}$/.test(id) || seen.has(id)) {
        throw new Error('Invalid or duplicate Hoshi Almanac record identity: ' + id);
      }
      seen.add(id);
      if (entry.witnesses != null &&
          (!Array.isArray(entry.witnesses) || entry.witnesses.length > 1000 ||
           entry.witnesses.some(witness => !isObject(witness)))) {
        throw new Error('Invalid witness list on Hoshi record ' + id + '.');
      }
      if (entry.synthesis.length > 100000) {
        throw new Error('Hoshi synthesis exceeds the supported size limit on record ' + id + '.');
      }
      if (entry.sha256 != null && entry.sha256 !== '' &&
          !/^[a-f0-9]{64}$/i.test(String(entry.sha256))) {
        throw new Error('Invalid declared digest format on Hoshi record ' + id + '.');
      }
    }
    return true;
  }

  function buildScene(payload, createdAt = new Date().toISOString()) {
    validateAlmanac(payload);
    const records = payload.entries;
    const plotZones = Array.from(new Set(records.map(entry => plotForSource(entry.source))));
    const provenance = [
      {
        artifact_id: DATA_ARTIFACT,
        role: 'other',
        artifact_kind: 'dataset',
        uri: DATA_URL,
        version: text(payload.updated_at || ''),
        notes: 'Published Hoshi Almanac JSON snapshot. Static snapshot; not a live SQLite connection.'
      },
      {
        artifact_id: MAPPING_ARTIFACT,
        role: 'other',
        artifact_kind: 'document',
        uri: MAPPING_URL,
        version: 'main',
        notes: 'Referenced Hoshi source mapping for the Research/Models versus Governance/Market plot assignment.'
      }
    ];
    const entities = [];
    const relations = [];

    for (const zone of plotZones) {
      entities.push({
        entity_id: 'hoshi-plot-' + zone.toLowerCase(),
        entity_type: 'place',
        label: zone + ' — ' + PLOT_NAMES[zone],
        description: 'Plot grouping derived using Hoshi Garden source classification.',
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'This is an institutional grouping in the Hoshi Garden projection, not an assessment of the truth of its contents.'
        },
        provenance_refs: [MAPPING_ARTIFACT],
        geometry: { representation: 'graph_node' },
        domain_data: { plot_id: zone, plot_name: PLOT_NAMES[zone], mapping_source: MAPPING_ARTIFACT }
      });
    }

    for (const entry of records) {
      const id = entry.id.trim().toUpperCase();
      const source = text(entry.source || 'hoshi-autonomous');
      const zone = plotForSource(source);
      const recordRef = 'hoshi-almanac:' + id;
      const rawStatus = text(entry.status);
      const stage = rawStatus.toUpperCase() === 'QUARANTINED' ? 'quarantined' : 'rooted';
      const timestamp = safeDate(entry.timestamp);

      provenance.push({
        artifact_id: recordRef,
        role: 'derived_synthesis',
        artifact_kind: 'document',
        uri: DATA_URL,
        version: text(entry.timestamp || ''),
        notes: 'Hoshi Almanac entry ' + id + '. Its source status is preserved verbatim and is not treated as independent verification.'
      });

      entities.push({
        entity_id: 'hoshi-record-' + id.toLowerCase(),
        entity_type: 'research_artifact',
        label: entry.topic.trim(),
        description: 'Hoshi Almanac record ' + id,
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'Archive presence and Hoshi workflow status do not independently establish source authenticity, evidentiary quality, or truth.'
        },
        provenance_refs: [recordRef],
        geometry: { representation: 'graph_node' },
        domain_data: {
          source_record_id: id,
          source: source,
          source_field_missing: !nonEmpty(entry.source),
          source_status: rawStatus,
          garden_stage_projection: stage,
          timestamp: timestamp,
          declared_sha256: text(entry.sha256 || ''),
          digest_scope: 'not established by this adapter',
          synthesis: entry.synthesis,
          witnesses: Array.isArray(entry.witnesses) ? entry.witnesses : [],
          capsule: isObject(entry.capsule) ? entry.capsule : null,
          plot_id: zone
        }
      });

      relations.push({
        relation_id: 'hoshi-membership-' + id.toLowerCase(),
        relation_type: 'part_of',
        from_entity: 'hoshi-record-' + id.toLowerCase(),
        to_entity: 'hoshi-plot-' + zone.toLowerCase(),
        directed: true,
        epistemic_status: 'inferred',
        provenance_refs: [recordRef, MAPPING_ARTIFACT]
      });
    }

    const snapshotDate = safeDate(payload.updated_at);
    const scene = {
      schema_version: 'LKI_SCENE_V1',
      scene_id: 'HOSHI-GARDEN-' + (snapshotDate || createdAt).replace(/[^0-9]/g, '').slice(0, 14),
      created_at: safeDate(createdAt) || new Date().toISOString(),
      title: 'Hoshi Garden — Almanac Snapshot',
      description: 'A read-only spatial projection of the published Hoshi Almanac records.',
      domain: 'lki_garden',
      reality_status: 'institutional_representation',
      spatial_reference: {
        coordinate_system: 'abstract_graph',
        units: 'renderer_layout_only',
        origin_description: 'Node placement is presentation layout, not a physical or epistemic coordinate.'
      },
      temporal_model: {
        model: 'static',
        time_basis: 'source_time',
        time_origin: snapshotDate,
        notes: 'The snapshot update timestamp and individual record timestamps are retained separately. No historical sequence is inferred.'
      },
      entities,
      relations,
      provenance,
      limitations: [
        'This view consumes the published static Hoshi Almanac JSON snapshot; it is not a live SQLite or authenticated Hoshi backend connection.',
        'The current export does not provide complete Plot, Tree, Trunk, Branch, Canopy Blossom, or root anatomy. Missing structures are not fabricated.',
        'The current export does not provide canonical Mycelial graph edges. No inferred lexical or visual links are presented as canonical relationships.',
        'Hoshi source status is preserved verbatim and is not interpreted as independent evidence verification or institutional promotion.',
        'Declared SHA-256 values are retained, but digest scope and verification are not established by this adapter.',
        'Witness metadata is displayed as source references supplied by Hoshi; listing a witness does not establish that it supports a synthesis.'
      ],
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
        adapter: 'lki-hoshi-garden-adapter/1.0.0',
        source_snapshot_updated_at: text(payload.updated_at || ''),
        source_record_count: records.length,
        plot_mapping_rule: 'Hoshi Garden mapping: source containing civic or brownfield → ZONE-300; otherwise → ZONE-200. Missing source uses Hoshi default hoshi-autonomous.',
        record_status_rule: 'Only source status QUARANTINED maps to projected garden stage quarantined; other statuses map to rooted, matching the Hoshi cloud-ingestion default. Original source status is retained.',
        source_data_url: DATA_URL
      }
    };
    validateScene(scene);
    return scene;
  }

  function validateScene(scene) {
    if (!isObject(scene) || scene.schema_version !== 'LKI_SCENE_V1' ||
        scene.domain !== 'lki_garden' || scene.reality_status !== 'institutional_representation') {
      throw new Error('Garden adapter produced an invalid LKI scene envelope.');
    }
    if (!Array.isArray(scene.entities) || !Array.isArray(scene.provenance) ||
        !Array.isArray(scene.relations) || !Array.isArray(scene.limitations)) {
      throw new Error('Garden scene is missing required collections.');
    }
    const entityIds = new Set(scene.entities.map(entity => entity.entity_id));
    const artifactIds = new Set(scene.provenance.map(item => item.artifact_id));
    for (const entity of scene.entities) {
      if (!Array.isArray(entity.provenance_refs) || entity.provenance_refs.length === 0 ||
          entity.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Garden scene entity has unresolved provenance: ' + entity.entity_id);
      }
    }
    for (const relation of scene.relations) {
      if (!entityIds.has(relation.from_entity) || !entityIds.has(relation.to_entity) ||
          !relation.provenance_refs.every(ref => artifactIds.has(ref))) {
        throw new Error('Garden scene relation has unresolved endpoints or provenance: ' + relation.relation_id);
      }
    }
    return true;
  }

  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content != null) element.textContent = text(content);
    return element;
  }

  function render(container, status, scene, state) {
    container.replaceChildren();
    const records = scene.entities.filter(entity => entity.entity_type === 'research_artifact');
    const plots = scene.entities.filter(entity => entity.entity_type === 'place');
    const controls = node('div', 'lumen-garden-controls');
    const search = node('input', 'lumen-garden-search');
    search.type = 'search';
    search.placeholder = 'Find a record by title or ID…';
    search.setAttribute('aria-label', 'Search Garden records');
    const filter = node('select', 'lumen-garden-filter');
    filter.setAttribute('aria-label', 'Filter Garden plots');
    [['ALL', 'All represented Plots'], ...plots.map(plot => [plot.domain_data.plot_id, plot.label])].forEach(([value, label]) => {
      const option = node('option', '', label);
      option.value = value;
      filter.appendChild(option);
    });
    const count = node('span', 'lumen-garden-record-count', records.length + ' records');
    controls.append(search, filter, count);
    container.appendChild(controls);

    const layout = node('div', 'lumen-garden-scene-layout');
    const plotColumn = node('div', 'lumen-garden-plots');
    const detail = node('aside', 'lumen-garden-record-detail');
    detail.setAttribute('aria-label', 'Selected Garden record details');
    detail.setAttribute('aria-live', 'polite');
    detail.appendChild(node('p', 'lumen-garden-detail-empty', 'Select a record to inspect its source metadata, synthesis, and witness references.'));
    layout.append(plotColumn, detail);
    container.appendChild(layout);

    const plotForEntity = new Map(plots.map(plot => [plot.domain_data.plot_id, plot]));
    let selectedId = '';

    function showDetail(record) {
      selectedId = record.entity_id;
      detail.replaceChildren();
      const data = record.domain_data;
      detail.appendChild(node('div', 'lumen-garden-detail-kicker', 'SOURCE RECORD · ' + data.source_record_id));
      detail.appendChild(node('h3', 'lumen-garden-detail-title', record.label));
      const metadata = node('dl', 'lumen-garden-metadata');
      const pairs = [
        ['Hoshi source status', data.source_status],
        ['Projected Garden stage', data.garden_stage_projection],
        ['Source', data.source],
        ['Plot', data.plot_id],
        ['Recorded', data.timestamp || 'Not supplied'],
        ['Declared SHA-256', data.declared_sha256 || 'Not supplied']
      ];
      for (const [label, value] of pairs) {
        metadata.append(node('dt', '', label), node('dd', '', value));
      }
      detail.appendChild(metadata);
      if (data.declared_sha256) {
        detail.appendChild(node('p', 'lumen-garden-digest-note', 'Digest retained as declared metadata; its byte scope and validity have not been independently verified here.'));
      }
      detail.appendChild(node('h4', 'lumen-garden-detail-section', 'Hoshi synthesis'));
      detail.appendChild(node('pre', 'lumen-garden-synthesis', data.synthesis || 'No synthesis supplied.'));
      detail.appendChild(node('h4', 'lumen-garden-detail-section', 'Witness references (' + data.witnesses.length + ')'));
      if (!data.witnesses.length) {
        detail.appendChild(node('p', 'lumen-garden-detail-empty', 'No witness references are included in this record.'));
      } else {
        const list = node('ul', 'lumen-garden-witnesses');
        data.witnesses.forEach(witness => {
          const item = node('li', '');
          const title = node('span', '', witness.title || 'Untitled source reference');
          item.appendChild(title);
          const meta = [witness.catalog, witness.year].filter(Boolean).join(' · ');
          if (meta) item.appendChild(node('small', '', meta));
          if (nonEmpty(witness.url)) {
            try {
              const url = new URL(witness.url);
              if (url.protocol === 'https:') {
                const link = node('a', '', 'Open source ↗');
                link.href = url.href;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                item.appendChild(link);
              }
            } catch (_) {}
          }
          list.appendChild(item);
        });
        detail.appendChild(list);
      }
      detail.appendChild(node('p', 'lumen-garden-epistemic-note', record.uncertainty.description));
      plotColumn.querySelectorAll('[data-record-id]').forEach(button => {
        const active = button.dataset.recordId === selectedId;
        button.setAttribute('aria-pressed', String(active));
      });
    }

    function draw() {
      plotColumn.replaceChildren();
      const query = search.value.trim().toLowerCase();
      const zone = filter.value;
      const visible = records.filter(record => {
        const data = record.domain_data;
        const zoneMatch = zone === 'ALL' || data.plot_id === zone;
        const queryMatch = !query || (record.label + ' ' + data.source_record_id + ' ' + data.source).toLowerCase().includes(query);
        return zoneMatch && queryMatch;
      });
      count.textContent = visible.length + ' / ' + records.length + ' records';
      for (const plot of plots) {
        const plotId = plot.domain_data.plot_id;
        if (zone !== 'ALL' && zone !== plotId) continue;
        const items = visible.filter(record => record.domain_data.plot_id === plotId);
        const section = node('section', 'lumen-garden-plot');
        section.setAttribute('aria-label', plot.label);
        const heading = node('div', 'lumen-garden-plot-heading');
        heading.append(node('div', 'lumen-garden-plot-symbol', '✧'), node('div', 'lumen-garden-plot-title', plot.label));
        heading.appendChild(node('span', 'lumen-garden-plot-count', items.length + ' specimens'));
        section.appendChild(heading);
        if (!items.length) {
          section.appendChild(node('p', 'lumen-garden-detail-empty', 'No records match this filter in this Plot.'));
        } else {
          const grid = node('div', 'lumen-garden-record-grid');
          for (const record of items) {
            const data = record.domain_data;
            const button = node('button', 'lumen-garden-record');
            button.type = 'button';
            button.dataset.recordId = record.entity_id;
            button.setAttribute('aria-pressed', String(record.entity_id === selectedId));
            button.appendChild(node('span', 'lumen-garden-record-stage', data.garden_stage_projection.toUpperCase()));
            button.appendChild(node('strong', 'lumen-garden-record-title', record.label));
            button.appendChild(node('span', 'lumen-garden-record-id', data.source_record_id + ' · ' + data.source_status));
            button.addEventListener('click', () => showDetail(record));
            grid.appendChild(button);
          }
          section.appendChild(grid);
        }
        plotColumn.appendChild(section);
      }
      if (selectedId && !visible.some(record => record.entity_id === selectedId)) {
        selectedId = '';
        detail.replaceChildren(node('p', 'lumen-garden-detail-empty', 'The selected record is outside the current filter.'));
      }
    }

    search.addEventListener('input', draw);
    filter.addEventListener('change', draw);
    draw();

    status.textContent = 'HOSHI STATIC SNAPSHOT · ' + (scene.domain_data.source_snapshot_updated_at || 'timestamp not supplied') +
      ' · ' + records.length + ' records · source status preserved';
    status.dataset.state = 'ready';
    state.scene = scene;
  }

  function showFailure(container, status, gardenUrl, error, retry) {
    status.textContent = 'GARDEN SNAPSHOT UNAVAILABLE · archive connection not assessed';
    status.dataset.state = 'error';
    container.replaceChildren();
    const panel = node('div', 'lumen-garden-fallback');
    panel.appendChild(node('h3', '', 'The Garden snapshot could not be loaded.'));
    panel.appendChild(node('p', '', text(error && error.message ? error.message : 'The data source did not respond.')));
    panel.appendChild(node('p', '', 'This does not establish whether Hoshi’s local or cloud archive is online.'));
    const actions = node('div', 'lumen-garden-fallback-actions');
    const button = node('button', '', 'Retry loading snapshot');
    button.type = 'button';
    button.addEventListener('click', retry);
    const link = node('a', '', 'Open the full Hoshi Garden ↗');
    link.href = gardenUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    actions.append(button, link);
    panel.appendChild(actions);
    container.appendChild(panel);
  }

  async function load(container, status, gardenUrl, state) {
    status.textContent = 'LOADING HOSHI ALMANAC SNAPSHOT…';
    status.dataset.state = 'loading';
    container.replaceChildren(node('p', 'lumen-garden-loading', 'Loading the published Hoshi Garden record snapshot…'));
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response;
      try {
        response = await fetch(DATA_URL, { cache: 'no-store', signal: controller.signal });
      } finally {
        clearTimeout(timeout);
      }
      if (!response.ok) throw new Error('Hoshi snapshot request returned HTTP ' + response.status + '.');
      const payload = await response.json();
      const scene = buildScene(payload);
      render(container, status, scene, state);
    } catch (error) {
      showFailure(container, status, gardenUrl, error, () => load(container, status, gardenUrl, state));
    }
  }

  function mount(options = {}) {
    const container = options.container;
    const status = options.status;
    const gardenUrl = options.gardenUrl;
    if (!container || !status || !nonEmpty(gardenUrl)) return false;
    const state = { scene: null };
    load(container, status, gardenUrl, state);
    return true;
  }

  window.LumenGardenScene = Object.freeze({
    DATA_URL,
    buildScene,
    validateAlmanac,
    validateScene,
    mount
  });
})();