import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Lumen's UI is tested without external services or remote providers.
  // The browser archive remains real IndexedDB in a fresh isolated context.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port === '4173') {
      return route.continue();
    }
    return route.abort();
  });
});


test('Garden-first landing mounts the native scene and preserves Lumen companion and advanced observatory', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#lumen-garden-experience')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A place for knowledge to grow.' })).toBeVisible();
  await expect(page.locator('#lumen-hoshi-garden-frame')).toHaveAttribute('src', /hoshi-engine\/hoshi\/index\.html/);
  await expect(page.getByRole('link', { name: 'Open full Hoshi Garden ↗' })).toHaveAttribute('target', '_blank');
  await expect(page.locator('#lumen-garden-native-scene')).toBeVisible();
  await expect(page.locator('#lumen-garden-companion-content #lumen-research-desk')).toBeVisible();
  await expect(page.locator('#lumen-garden-companion-content #chat-log')).toBeAttached();
  await expect(page.locator('#lumen-legacy-observatory')).not.toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Lumen model' }).click();
  await expect(page.locator('#lumen-legacy-observatory')).toHaveAttribute('open', '');
  await expect(page.locator('#avatar-stage')).toBeVisible();
  expect(pageErrors).toEqual([]);
});


test('native Garden scene renders source-backed records through the read-only Hoshi bridge', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const snapshot = {
    contract: 'HOSHI_GARDEN_SCENE_BRIDGE_V1',
    authority: 'visualization_only',
    source: { system: 'hoshi-engine', mode: 'standalone_cache', generated_at: '2026-12-31T00:00:00Z' },
    records: [{
      source_ref: { system: 'hoshi-engine', local_id: 'FR-TEST-001' },
      label: 'Coastal Ecosystem Research',
      plot: 'ALMANAC::ZONE-200::RESEARCH::FR-TEST-001',
      lifecycle_stage: 'rooted',
      invariant: 'A test-only source record for renderer validation.'
    }],
    relationships: { availability: 'unavailable', items: null },
    limitations: ['Test fixture only.']
  };
  const bridgePage = `<!doctype html><html><body><script>
    const snapshot = ${JSON.stringify(snapshot)};
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.type !== 'LKI_GARDEN_SNAPSHOT_REQUEST_V1') return;
      window.parent.postMessage({
        type: 'HOSHI_GARDEN_SNAPSHOT_RESPONSE_V1',
        request_id: event.data.request_id,
        snapshot
      }, event.origin);
    });
  <\/script></body></html>`;
  await page.route('https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html', route =>
    route.fulfill({ status: 200, contentType: 'text/html', body: bridgePage })
  );
  await page.goto('/');
  await expect(page.locator('#lumen-scene-source')).toHaveText('Standalone Hoshi cache');
  await expect(page.locator('#lumen-scene-record-list')).toContainText('Coastal Ecosystem Research');
  await expect(page.locator('#lumen-scene-inspector-content')).toContainText('FR-TEST-001');
  await expect(page.locator('[data-scene-view="mycelium"]')).toBeDisabled();
  await expect(page.locator('#lumen-scene-status')).toContainText('relationship data unavailable');
  expect(pageErrors).toEqual([]);
});

test('native Garden scene rejects unsupported projection contracts', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    try {
      window.LumenGardenScene.normalize({ contract: 'UNRECOGNIZED', authority: 'visualization_only' });
      return 'accepted';
    } catch (_) {
      return 'rejected';
    }
  });
  expect(result).toBe('rejected');
});

test('Garden unavailable state exposes a working retry action', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const root = document.createElement('div');
    let retryCount = 0;
    const view = window.LumenGardenScene.mount(root, { onRetry: () => { retryCount += 1; } });
    view.setUnavailable('Test source unavailable.');
    const retry = root.querySelector('.lumen-scene-retry');
    const label = retry?.textContent || '';
    retry?.click();
    return { label, retryCount };
  });
  expect(result).toEqual({ label: 'Retry connection', retryCount: 1 });
});

test('Garden companion can collapse and expand without replacing the existing Lumen conversation', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lumen-garden-collapse').click();
  await expect(page.locator('#lumen-garden-companion-content')).toBeHidden();
  await page.locator('#lumen-garden-companion-button').click();
  await expect(page.locator('#lumen-garden-companion-content')).toBeVisible();
  await expect(page.locator('#prompt-input')).toBeAttached();
});

test('Veyra Atelier renders a schema-backed 3×3 scene with scientific and immersive profiles', async ({ page }) => {
  const cells = [];
  for (let y = 0; y < 3; y += 1) {
    for (let x = 0; x < 3; x += 1) {
      cells.push({
        entity_id: 'cell-' + x + '-' + y,
        entity_type: 'environment',
        label: 'World cell (' + x + ', ' + y + ')',
        epistemic_status: 'simulated',
        uncertainty: { level: 'not_assessed', description: 'Synthetic model values; not sensor observations.' },
        provenance_refs: ['run', 'world'],
        geometry: { representation: 'grid_cell' },
        state_samples: [0, 1, 2, 3].map(index => ({
          time_index: index,
          time_label: ['Cycle 1 · illumination', 'Cycle 1 · warming', 'Cycle 1 · inundation', 'Cycle 1 · drainage'][index],
          state: { depth: index, light: 80 + index * 10, temperature: 40 + index, nutrients: 50, flow: 0.4 },
          source_ref: 'run'
        })),
        domain_data: { cell: [x, y], row_elevation: [75, 50, 15][y] }
      });
    }
  }
  const scene = {
    schema_version: 'LKI_SCENE_V1',
    scene_id: 'VEYRA-E2E-001',
    created_at: '2026-12-31T00:00:00Z',
    title: 'Veyra · Browser fixture',
    description: 'Synthetic fixture for browser renderer testing.',
    domain: 'veyra',
    reality_status: 'computational_model',
    spatial_reference: { coordinate_system: 'grid', units: 'cell', origin_description: 'Test grid.' },
    temporal_model: { model: 'discrete_steps', time_basis: 'model_time', step_unit: 'phase', duration: 4 },
    entities: [
      {
        entity_id: 'component-m1',
        entity_type: 'component',
        label: 'membrane · m1',
        description: 'Test component.',
        epistemic_status: 'simulated',
        uncertainty: { level: 'not_assessed', description: 'Synthetic component.' },
        provenance_refs: ['design', 'run'],
        geometry: { representation: 'grid_cell' },
        domain_data: { component_id: 'm1', kind: 'membrane', cell: [1, 1] }
      },
      ...cells,
      {
        entity_id: 'run-summary',
        entity_type: 'experiment',
        label: 'Veyra run · browser fixture',
        description: 'Test run.',
        epistemic_status: 'simulated',
        uncertainty: { level: 'not_assessed', description: 'Synthetic model output.' },
        provenance_refs: ['design', 'run', 'engine', 'world'],
        geometry: { representation: 'none' },
        state_samples: [0, 1, 2, 3].map(index => ({
          time_index: index,
          time_label: ['Cycle 1 · illumination', 'Cycle 1 · warming', 'Cycle 1 · inundation', 'Cycle 1 · drainage'][index],
          state: { energy_acquired: 2, nutrients_acquired: 1 },
          source_ref: 'run'
        })),
        domain_data: { novel: false, maintenance_fraction: 1, energy_acquired: 8, nutrients_acquired: 4 }
      }
    ],
    relations: [{
      relation_id: 'edge-1',
      relation_type: 'supports',
      from_entity: 'component-m1',
      to_entity: 'run-summary',
      directed: false,
      epistemic_status: 'simulated',
      provenance_refs: ['design', 'run']
    }],
    provenance: [
      { artifact_id: 'design', role: 'simulation_input', artifact_kind: 'experiment', content_sha256: 'a'.repeat(64), version: 'test', notes: 'Fixture.' },
      { artifact_id: 'run', role: 'simulation_output', artifact_kind: 'simulation_state', content_sha256: 'b'.repeat(64), version: 'test', notes: 'Fixture.' },
      { artifact_id: 'engine', role: 'other', artifact_kind: 'document', uri: 'https://github.com/thefourceprinciples/Lumen', version: 'test', notes: 'Fixture.' },
      { artifact_id: 'world', role: 'other', artifact_kind: 'document', uri: 'https://github.com/thefourceprinciples/Lumen', version: 'test', notes: 'Fixture.' }
    ],
    limitations: ['Synthetic browser fixture only.']
  };
  await page.route('http://127.0.0.1:8000/atelier/veyra/scene', route =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(scene) })
  );
  await page.goto('/');
  await page.evaluate(() => window.openVeyraAtelier());
  await page.locator('#vy-design').fill(JSON.stringify({
    name: 'Browser fixture',
    cycles: 1,
    nodes: [{ id: 'm1', kind: 'membrane', cell: [1, 1] }],
    edges: []
  }));
  await page.locator('#vy-visualize').click();
  await expect(page.locator('#vy-visualization .lki-vo-cell')).toHaveCount(9);
  await expect(page.locator('#vy-visualization .lki-vo-metric')).toHaveCount(4);
  await expect(page.locator('#vy-visualization')).toContainText('not physical sensor observations');
  await page.locator('#vy-visualization .lki-vo-profile-switch button').nth(1).click();
  await expect(page.locator('#vy-visualization .lki-vo-shell')).toHaveClass(/lki-vo-profile-immersive/);
  await page.locator('#vy-visualization .lki-vo-phase').selectOption('1');
  await expect(page.locator('#vy-visualization .lki-vo-cell').first()).toContainText('90');
  await page.locator('#vy-visualization .lki-vo-component').click();
  await expect(page.locator('#vy-visualization .lki-vo-inspector')).toContainText('membrane · m1');
});

test('observatory boots with its original visual structure and all ten archetypes', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.locator('#avatar-stage')).toBeAttached();
  await expect(page.locator('#lumen-research-desk')).toBeVisible();
  await expect(page.locator('#lumen-research-desk')).toContainText('Steward Console');
  await expect(page.locator('#lumen-desk-output #chat-log')).toBeVisible();
  await expect(page.locator('.panel-right .input-row')).toHaveCount(0);
  await expect(page.locator('.panel-right > .tool-strip')).toHaveCount(0);
  await expect(page.locator('#lumen-advanced-tools .tool-strip')).toHaveCount(1);
  await expect(page.locator('#lumen-advanced-tools .curator-bar')).toHaveCount(1);
  await expect(page.locator('#lumen-advanced-tools .scholar-bar')).toHaveCount(1);
  await expect(page.locator('.desk-advanced-tools')).not.toHaveAttribute('open', '');
  await expect(page.locator('#prompt-input')).toBeHidden();
  await expect(page.locator('#btn-open-cad-workbench')).toHaveCount(0);
  await expect(page.locator('#lumen-open-cad')).toHaveCount(1);
  await expect(page.locator('.panel-right textarea:visible')).toHaveCount(1);
  await expect(page.locator('#lumen-investigation-question')).toBeVisible();
  await expect(page.locator('#lumen-destination-nav button')).toHaveCount(5);
  await expect(page.locator('#persona-select option')).toHaveCount(10);
  await expect(page.locator('.panel-left')).toBeAttached();
  await expect(page.locator('.panel-right')).toBeAttached();

  expect(pageErrors).toEqual([]);
});

test('SPC toggle is absent and CAD Workbench opens with a bounded sample request', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.locator('#btn-spc-mode')).toHaveCount(0);
  await page.locator('#lumen-open-cad').click();

  const dialog = page.locator('#lumen-cad-workbench');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: /CAD Workbench/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'Load sample request' }).click();
  await expect(dialog.locator('#lumen-cad-request')).toHaveValue(/100 mm wide, 80 mm deep, and 8 mm thick/);

  expect(pageErrors).toEqual([]);
});

test('CAD workbench validates a model proposal and renders the parametric mesh', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.LumenCadStage?.buildParametricSpec));

  await page.locator('#lumen-open-cad').click();
  const dialog = page.locator('#lumen-cad-workbench');
  await expect(dialog).toBeVisible();
  await dialog.locator('#lumen-cad-request').fill('Create the standard test mounting plate.');

  await page.evaluate(() => {
    window.queryModel = async () => ({
      engine: 'E2E MOCK MODEL',
      reply: JSON.stringify({
        shape: 'plate',
        part_id: 'mounting_plate',
        part_file: 'mounting_plate.stl',
        material: '6061_T6',
        width_mm: 100,
        depth_mm: 80,
        height_mm: 8,
        center_bore_mm: 20,
        holes: [
          { x: -35, y: -25, dia_mm: 6 },
          { x: 35, y: -25, dia_mm: 6 },
          { x: -35, y: 25, dia_mm: 6 },
          { x: 35, y: 25, dia_mm: 6 }
        ],
        design_notes: 'Symmetric mounting plate.',
        manufacturing_notes: 'Prototype mesh only; review before manufacture.'
      })
    });
  });

  await dialog.getByRole('button', { name: 'Develop outputs + render' }).click();
  await expect(dialog.locator('#lumen-cad-status')).toContainText('Proposal validated and rendered');
  await expect(page.locator('#cad-hud-name')).toHaveText('mounting_plate.stl');
  await expect(page.locator('#cad-hud-dims')).toContainText('100.00');
  const renderState = await page.evaluate(() => ({
    meshCount: window.LumenCadStage.group.children.length,
    cadVisible: window.LumenCadStage.group.visible
  }));
  expect(renderState.meshCount).toBeGreaterThan(0);
  expect(renderState.cadVisible).toBe(true);
});

test('local Knowledge Search finds archive records, preserves quarantine labels, and renders hostile text literally', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#lumen-research-desk')).toBeVisible();

  const writeResults = await page.evaluate(async () => {
    const checkpoint = await window.LumenArchiveDB.putRecord(
      'INVESTIGATION_e2e-quartz',
      'investigation_checkpoint',
      {
        id: 'e2e-quartz',
        title: 'Quartz field investigation',
        question: 'How does quartz behave in coastal pools?',
        role: 'base',
        updatedAt: new Date().toISOString(),
        conversation: [],
        chatHistory: [],
        events: [],
        status: 'LOCAL_CHECKPOINT'
      }
    );
    const source = await window.LumenArchiveDB.putRecord(
      'SOURCE_e2e-hostile',
      'investigation_source',
      {
        id: 'SOURCE_e2e-hostile',
        name: 'quartz-hostile-source.md',
        text: 'Quartz notes <img id="lumen-xss-proof" src=x onerror="window.__lumenXss = true">',
        sha256: 'a'.repeat(64),
        size: 80
      }
    );
    return { checkpoint, source };
  });
  expect(writeResults.checkpoint).toBeTruthy();
  expect(writeResults.source).toBeTruthy();

  await page.locator('#lumen-garden-experience .lumen-garden-nav [data-destination="knowledge"]').click();
  const dialog = page.locator('#lumen-knowledge-search');
  await expect(dialog).toBeVisible();
  await page.locator('#lks-query').fill('quartz');
  await page.getByRole('button', { name: 'Search archive' }).click();

  await expect(dialog.getByRole('heading', { name: 'Quartz field investigation' })).toBeVisible();
  await expect(dialog.getByText('QUARANTINED · NOT AVAILABLE TO MODEL CONTEXT')).toBeVisible();
  await expect(dialog.locator('#lumen-xss-proof')).toHaveCount(0);
  expect(await page.evaluate(() => window.__lumenXss === true)).toBe(false);

  await dialog.getByRole('button', { name: 'Open investigation' }).click();
  await expect(page.locator('#lumen-investigation-title')).toHaveValue('Quartz field investigation');
});

test('browser credentials are not written to persistent localStorage', async ({ page }) => {
  await page.goto('/');
  const stored = await page.evaluate(() => {
    window.LumenSecrets.set('LUMEN_GEMINI_KEY', 'e2e-session-only-key');
    return window.localStorage.getItem('LUMEN_GEMINI_KEY');
  });
  expect(stored).toBeNull();
  expect(await page.evaluate(() => window.LumenSecrets.get('LUMEN_GEMINI_KEY'))).toBe('e2e-session-only-key');
});

test('destination navigation opens the existing Research, Workbench, and Governance capabilities', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /Research/ }).click();
  await expect(page.locator('#lumen-investigation-question')).toBeFocused();

  await page.locator('#lumen-garden-experience [data-destination="workbench"]').click();
  expect(await page.evaluate(() => window.LUMEN_STATE.allToolsOpen)).toBe(true);

  await page.locator('#lumen-garden-experience .lumen-garden-nav [data-destination="stewardship"]').click();
  await expect(page.locator('#provenance-modal')).toBeVisible();
});

test('the destination strip remains usable on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const nav = page.locator('#lumen-garden-experience .lumen-garden-nav');
  await expect(nav).toBeVisible();
  await expect(nav.locator('button')).toHaveCount(5);
  const dimensions = await nav.evaluate(element => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    overflowX: getComputedStyle(element).overflowX
  }));
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.scrollWidth).toBeGreaterThanOrEqual(dimensions.width);
  expect(dimensions.overflowX).toBe('auto');
});
