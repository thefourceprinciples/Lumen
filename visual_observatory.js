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

  window.LumenVisualObservatory = Object.freeze({
    validateScene,
    renderVeyraScene
  });
})();