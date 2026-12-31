/* Shared LKI Visual Observatory browser renderer.
   Domain adapters provide validated LKI_SCENE_V1 objects. Renderers are read-only. */
(() => {
  'use strict';

  function el(tag, className, value) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (value !== undefined && value !== null) item.textContent = String(value);
    return item;
  }

  function validateScene(scene, domain) {
    if (!scene || scene.schema_version !== 'LKI_SCENE_V1' || scene.domain !== domain ||
        !Array.isArray(scene.entities) || !Array.isArray(scene.relations) ||
        !Array.isArray(scene.provenance) || !Array.isArray(scene.limitations)) {
      throw new Error('Unsupported or incomplete LKI scene.');
    }
    const entityIds = new Set(scene.entities.map(item => item.entity_id));
    const artifactIds = new Set(scene.provenance.map(item => item.artifact_id));
    if (entityIds.size !== scene.entities.length || artifactIds.size !== scene.provenance.length) {
      throw new Error('Scene contains duplicate entity or provenance identifiers.');
    }
    for (const entity of scene.entities) {
      if (!Array.isArray(entity.provenance_refs) || !entity.provenance_refs.length ||
          entity.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Scene entity has unresolved provenance: ' + entity.entity_id);
      }
    }
    for (const relation of scene.relations) {
      if (!entityIds.has(relation.from_entity) || !entityIds.has(relation.to_entity) ||
          !Array.isArray(relation.provenance_refs) ||
          relation.provenance_refs.some(ref => !artifactIds.has(ref))) {
        throw new Error('Scene relation has unresolved endpoints or provenance.');
      }
    }
    return true;
  }

  function renderVeyraScene(scene, root) {
    validateScene(scene, 'veyra');
    if (scene.reality_status !== 'computational_model') {
      throw new Error('Veyra scene must remain a computational model.');
    }
    const components = scene.entities.filter(item => item.entity_type === 'component');
    const cells = scene.entities.filter(item => item.entity_type === 'environment');
    const summary = scene.entities.find(item => item.entity_type === 'experiment');
    if (cells.length !== 9 || !summary || !Array.isArray(summary.state_samples)) {
      throw new Error('Veyra scene is missing its 3×3 environment or run summary.');
    }
    const phases = summary.state_samples;
    if (!phases.length || cells.some(cell => !Array.isArray(cell.state_samples) || cell.state_samples.length !== phases.length)) {
      throw new Error('Veyra scene has incomplete phase samples.');
    }

    root.replaceChildren();
    const shell = el('section', 'lki-vo-shell lki-vo-profile-scientific');
    shell.setAttribute('aria-label', 'Veyra Visual Observatory');
    const toolbar = el('div', 'lki-vo-toolbar');
    const heading = el('div', 'lki-vo-heading');
    heading.append(el('strong', '', 'VEYRA · SCIENTIFIC SCENE'));
    heading.append(el('span', '', scene.title));
    toolbar.appendChild(heading);
    const profile = el('div', 'lki-vo-profile-switch');
    profile.setAttribute('role', 'group');
    profile.setAttribute('aria-label', 'Presentation profile');
    const scientific = el('button', '', 'Scientific');
    scientific.type = 'button';
    scientific.setAttribute('aria-pressed', 'true');
    const immersive = el('button', '', 'Immersive');
    immersive.type = 'button';
    immersive.setAttribute('aria-pressed', 'false');
    profile.append(scientific, immersive);
    toolbar.appendChild(profile);
    shell.appendChild(toolbar);

    const metrics = summary.domain_data;
    const metricRow = el('div', 'lki-vo-metrics');
    const metricItems = [
      ['Structural signature novelty', metrics.novel ? 'Different from seed fixtures' : 'Matches a seed fixture'],
      ['Maintenance paid', (Number(metrics.maintenance_fraction) * 100).toFixed(1) + '%'],
      ['Energy acquired', Number(metrics.energy_acquired).toFixed(2) + ' synthetic units'],
      ['Nutrients acquired', Number(metrics.nutrients_acquired).toFixed(2) + ' synthetic units']
    ];
    metricItems.forEach(([label, value]) => {
      const card = el('div', 'lki-vo-metric');
      card.append(el('small', '', label), el('strong', '', value));
      metricRow.appendChild(card);
    });
    shell.appendChild(metricRow);

    const controls = el('div', 'lki-vo-controls');
    const phaseLabel = el('label', '', 'Simulation phase');
    const phaseSelect = el('select', 'lki-vo-phase');
    phaseSelect.setAttribute('aria-label', 'Select simulation phase');
    phases.forEach((phase, index) => {
      const option = el('option', '', phase.time_label || ('Phase ' + (index + 1)));
      option.value = String(index);
      phaseSelect.appendChild(option);
    });
    phaseLabel.appendChild(phaseSelect);
    controls.appendChild(phaseLabel);
    controls.appendChild(el('span', 'lki-vo-simulation-note', 'Synthetic model values · not physical sensor observations'));
    shell.appendChild(controls);

    const grid = el('div', 'lki-vo-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Three by three Veyra world grid');
    const inspector = el('aside', 'lki-vo-inspector');
    inspector.setAttribute('aria-live', 'polite');
    inspector.setAttribute('aria-label', 'Veyra entity inspector');
    const relationPanel = el('section', 'lki-vo-relations');
    relationPanel.appendChild(el('h4', '', 'DESIGN RELATIONSHIPS'));
    const relationList = el('div', 'lki-vo-relation-list');
    relationPanel.appendChild(relationList);

    let selected = summary.entity_id;
    function inspect(entity) {
      selected = entity.entity_id;
      inspector.replaceChildren();
      inspector.append(el('div', 'lki-vo-kicker', 'ENTITY INSPECTOR'),
        el('h3', '', entity.label),
        el('p', 'lki-vo-epistemic', 'Epistemic status: ' + entity.epistemic_status),
        el('p', 'lki-vo-uncertainty', entity.uncertainty.description));
      const refs = el('ul', 'lki-vo-provenance-list');
      entity.provenance_refs.forEach(ref => refs.appendChild(el('li', '', ref)));
      inspector.append(el('h5', '', 'PROVENANCE REFERENCES'), refs);
    }

    function drawGrid() {
      const phaseIndex = Number(phaseSelect.value || 0);
      grid.replaceChildren();
      for (let y = 0; y < 3; y += 1) {
        for (let x = 0; x < 3; x += 1) {
          const cell = cells.find(item => {
            const pos = item.domain_data.cell;
            return pos[0] === x && pos[1] === y;
          });
          if (!cell) throw new Error('Veyra scene is missing world cell (' + x + ', ' + y + ').');
          const sample = cell.state_samples[phaseIndex];
          const state = sample.state;
          const tile = el('section', 'lki-vo-cell');
          tile.append(el('div', 'lki-vo-cell-title', 'CELL (' + x + ', ' + y + ') · ELEVATION ' + cell.domain_data.row_elevation));
          const values = el('dl', 'lki-vo-environment');
          [
            ['Depth', state.depth],
            ['Light', state.light],
            ['Temperature', state.temperature],
            ['Nutrients', state.nutrients],
            ['Flow', state.flow]
          ].forEach(([label, value]) => values.append(el('dt', '', label), el('dd', '', String(value))));
          tile.appendChild(values);
          const occupants = components.filter(component => {
            const pos = component.domain_data.cell;
            return pos[0] === x && pos[1] === y;
          });
          const componentList = el('div', 'lki-vo-components');
          occupants.forEach(component => {
            const button = el('button', selected === component.entity_id ? 'lki-vo-component is-selected' : 'lki-vo-component', component.domain_data.kind + ' · ' + component.domain_data.component_id);
            button.type = 'button';
            button.addEventListener('click', () => {
              inspect(component);
              drawGrid();
            });
            componentList.appendChild(button);
          });
          if (!occupants.length) componentList.appendChild(el('span', 'lki-vo-empty-cell', 'No design component'));
          tile.appendChild(componentList);
          tile.appendChild(el('span', 'lki-vo-cell-status', 'SIMULATED STATE'));
          grid.appendChild(tile);
        }
      }
    }

    scene.relations.forEach(relation => {
      const from = scene.entities.find(entity => entity.entity_id === relation.from_entity);
      const to = scene.entities.find(entity => entity.entity_id === relation.to_entity);
      const item = el('div', 'lki-vo-relation');
      item.append(el('strong', '', relation.relation_type),
        el('span', '', (from?.label || relation.from_entity) + ' ↔ ' + (to?.label || relation.to_entity)),
        el('small', '', 'Status: ' + relation.epistemic_status));
      relationList.appendChild(item);
    });
    if (!scene.relations.length) relationList.appendChild(el('p', 'lki-vo-empty-cell', 'No design relationships supplied.'));

    const layout = el('div', 'lki-vo-layout');
    layout.append(grid, inspector);
    shell.append(layout, relationPanel);

    const limitations = el('details', 'lki-vo-limitations');
    limitations.appendChild(el('summary', '', 'Model assumptions and limitations'));
    const list = el('ul', '');
    scene.limitations.forEach(item => list.appendChild(el('li', '', item)));
    limitations.appendChild(list);
    const provenance = el('details', 'lki-vo-limitations');
    provenance.appendChild(el('summary', '', 'Scene provenance and reproducibility'));
    const provenanceList = el('ul', '');
    scene.provenance.forEach(item => {
      const line = el('li', '');
      line.append(el('strong', '', item.role + ' · ' + item.artifact_kind),
        el('span', '', item.artifact_id),
        el('small', '', item.version || 'Version not supplied'));
      if (item.uri) {
        const link = el('a', '', 'Open source');
        link.href = item.uri;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        line.appendChild(link);
      }
      if (item.notes) line.appendChild(el('p', '', item.notes));
      provenanceList.appendChild(line);
    });
    provenance.appendChild(provenanceList);
    shell.append(limitations, provenance);
    shell.appendChild(el('p', 'lki-vo-footer', 'LKI_SCENE_V1 · read-only projection · rendering cannot alter simulation results, evidence, or review status.'));
    root.appendChild(shell);

    phaseSelect.addEventListener('change', drawGrid);
    scientific.addEventListener('click', () => setProfile('scientific'));
    immersive.addEventListener('click', () => setProfile('immersive'));
    function setProfile(name) {
      shell.classList.toggle('lki-vo-profile-immersive', name === 'immersive');
      shell.classList.toggle('lki-vo-profile-scientific', name === 'scientific');
      scientific.setAttribute('aria-pressed', String(name === 'scientific'));
      immersive.setAttribute('aria-pressed', String(name === 'immersive'));
    }
    drawGrid();
    inspect(summary);
    return { scene, setProfile };
  }

  function renderChronovisorScene(scene, root) {
    validateScene(scene, 'chronovisor');
    if (scene.reality_status !== 'historical_reconstruction') {
      throw new Error('Chronovisor scene must retain its historical reconstruction status.');
    }
    const dossier = scene.entities.find(entity => entity.entity_id === 'chronovisor-dossier');
    const anchors = scene.entities.filter(entity => entity.domain_data && entity.domain_data.file);
    const scenarios = scene.entities.filter(entity => entity.entity_type === 'annotation');
    if (!dossier || !Array.isArray(scenarios)) throw new Error('Chronovisor scene is missing its dossier or scenario entities.');

    root.replaceChildren();
    const shell = el('section', 'lki-vo-shell lki-chrono-shell lki-vo-profile-scientific');
    shell.setAttribute('aria-label', 'Chronovisor Visual Observatory scene');
    const toolbar = el('div', 'lki-vo-toolbar');
    const heading = el('div', 'lki-vo-heading');
    heading.append(el('strong', '', 'CHRONOVISOR · HISTORICAL RECONSTRUCTION'));
    heading.append(el('span', '', scene.title));
    toolbar.appendChild(heading);
    const profile = el('div', 'lki-vo-profile-switch');
    profile.setAttribute('role', 'group');
    profile.setAttribute('aria-label', 'Presentation profile');
    const scientific = el('button', '', 'Scientific');
    scientific.type = 'button';
    scientific.setAttribute('aria-pressed', 'true');
    const immersive = el('button', '', 'Immersive');
    immersive.type = 'button';
    immersive.setAttribute('aria-pressed', 'false');
    profile.append(scientific, immersive);
    toolbar.appendChild(profile);
    shell.appendChild(toolbar);

    const gate = el('div', scene.domain_data.underdetermined_gate ? 'lki-chrono-gate is-underdetermined' : 'lki-chrono-gate');
    gate.append(el('strong', '', scene.domain_data.underdetermined_gate ? 'UNDERDETERMINED GATE ACTIVE' : 'SCENARIO MARGIN ABOVE CONFIGURED GATE'),
      el('span', '', 'Heuristic score margin: ' + Number(scene.domain_data.scenario_margin).toFixed(3) + ' · threshold 0.080'));
    shell.appendChild(gate);

    const timelineNotice = el('div', 'lki-chrono-timeline-notice');
    timelineNotice.append(el('strong', '', 'No structured historical event timeline is present in this case export.'),
      el('p', '', 'The adapter does not convert date-like strings in narrative prose into historical events or timeline points.'));
    shell.appendChild(timelineNotice);

    const dossierPanel = el('section', 'lki-chrono-dossier');
    dossierPanel.append(el('div', 'lki-vo-kicker', 'DERIVED DOSSIER · ' + (dossier.label || 'Chronovisor')),
      el('h3', '', dossier.domain_data.target || scene.title),
      el('p', 'lki-vo-epistemic', 'Epistemic status: inferred · Uncertainty: high'),
      el('pre', 'lki-chrono-narrative', dossier.domain_data.narrative || 'No dossier narrative supplied.'));
    if (dossier.domain_data.rejected_for_now) {
      dossierPanel.append(el('h4', '', 'Rejected / withheld for now'),
        el('p', 'lki-chrono-note', dossier.domain_data.rejected_for_now));
    }
    if (dossier.domain_data.next_branches) {
      dossierPanel.append(el('h4', '', 'Next investigative branches'),
        el('p', 'lki-chrono-note', dossier.domain_data.next_branches));
    }
    shell.appendChild(dossierPanel);

    const scenarioPanel = el('section', 'lki-chrono-section');
    scenarioPanel.appendChild(el('h3', '', 'SCENARIO COMPARISON · HEURISTIC FIT, NOT PROBABILITY'));
    const scenarioGrid = el('div', 'lki-chrono-scenarios');
    scenarios.sort((a, b) => Number(b.domain_data.heuristic_fit_score) - Number(a.domain_data.heuristic_fit_score)).forEach(scenario => {
      const data = scenario.domain_data;
      const card = el('article', 'lki-chrono-scenario');
      const head = el('div', 'lki-chrono-scenario-head');
      head.append(el('strong', '', scenario.label),
        el('span', '', Number(data.heuristic_fit_score).toFixed(3)));
      card.appendChild(head);
      const components = el('dl', 'lki-chrono-score-components');
      Object.entries(data.score_components || {}).forEach(([key, value]) => {
        components.append(el('dt', '', key), el('dd', '', Number(value).toFixed(2)));
      });
      card.appendChild(components);
      if (data.notes) card.appendChild(el('p', 'lki-chrono-note', data.notes));
      card.appendChild(el('small', 'lki-chrono-note', 'Status: inferred · score is a user-editable heuristic, not calibrated confidence.'));
      scenarioGrid.appendChild(card);
    });
    scenarioPanel.appendChild(scenarioGrid);
    shell.appendChild(scenarioPanel);

    const anchorPanel = el('section', 'lki-chrono-section');
    anchorPanel.append(el('h3', '', 'SOURCE ANCHORS · ' + anchors.length + ' INCLUDED'),
      el('p', 'lki-chrono-note', 'Tier labels are preserved as Chronovisor triage metadata. They are not independently authenticated or mapped to individual dossier claims.'));
    const anchorGrid = el('div', 'lki-chrono-anchors');
    anchors.forEach(anchor => {
      const data = anchor.domain_data;
      const card = el('article', 'lki-chrono-anchor');
      card.append(el('div', 'lki-chrono-anchor-head',
        'TIER ' + data.tier_label + ' · ' + data.anchor_type),
        el('h4', '', anchor.label),
        el('small', 'lki-chrono-note', data.file));
      if (data.declared_sha256) {
        card.append(el('code', 'lki-chrono-digest', data.declared_sha256));
      }
      if (data.source_url) {
        const link = el('a', '', 'Open source document ↗');
        link.href = data.source_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        card.appendChild(link);
      } else {
        card.appendChild(el('small', 'lki-chrono-note', 'No direct source URL supplied in this export.'));
      }
      if (data.text_excerpt) {
        const details = el('details', 'lki-chrono-source-excerpt');
        details.appendChild(el('summary', '', 'Inspect source excerpt'));
        details.appendChild(el('pre', '', data.text_excerpt));
        card.appendChild(details);
      }
      anchorGrid.appendChild(card);
    });
    if (!anchors.length) anchorGrid.appendChild(el('p', 'lki-chrono-note', 'No source anchors were included in this case export.'));
    anchorPanel.appendChild(anchorGrid);
    shell.appendChild(anchorPanel);

    const limitations = el('details', 'lki-vo-limitations');
    limitations.appendChild(el('summary', '', 'Epistemic limitations and provenance'));
    const list = el('ul', '');
    scene.limitations.forEach(item => list.appendChild(el('li', '', item)));
    limitations.appendChild(list);
    scene.provenance.forEach(item => {
      const line = el('p', 'lki-chrono-note', item.role + ' · ' + item.artifact_id + ' · ' + (item.notes || ''));
      if (item.uri) {
        const link = el('a', '', ' Open source');
        link.href = item.uri;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        line.appendChild(link);
      }
      limitations.appendChild(line);
    });
    shell.appendChild(limitations);
    shell.appendChild(el('p', 'lki-vo-footer', 'LKI_SCENE_V1 · read-only projection · no source-to-claim support or historical event sequence is inferred.'));
    root.appendChild(shell);

    scientific.addEventListener('click', () => setProfile('scientific'));
    immersive.addEventListener('click', () => setProfile('immersive'));
    function setProfile(name) {
      shell.classList.toggle('lki-vo-profile-immersive', name === 'immersive');
      shell.classList.toggle('lki-vo-profile-scientific', name === 'scientific');
      scientific.setAttribute('aria-pressed', String(name === 'scientific'));
      immersive.setAttribute('aria-pressed', String(name === 'immersive'));
    }
    return { scene, setProfile };
  }

  window.LumenVisualObservatory = Object.freeze({
    validateScene,
    renderVeyraScene,
    renderChronovisorScene
  });
})();