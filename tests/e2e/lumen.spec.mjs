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

test('native Garden Tree Inspector navigates append-only history snapshots', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const snapshot = {
    contract: 'HOSHI_GARDEN_SCENE_BRIDGE_V1',
    authority: 'visualization_only',
    source: { system: 'hoshi-engine', mode: 'backend_live', generated_at: '2026-12-31T00:00:00Z' },
    records: [{
      source_ref: { system: 'hoshi-engine', local_id: 'FR-TEMPORAL-001' },
      label: 'Temporal Test Tree',
      plot: 'Research Plot',
      lifecycle_stage: 'rooted',
      invariant: 'Recorded state changes remain inspectable.'
    }],
    relationships: { availability: 'available', items: [] },
    limitations: []
  };
  const history = {
    availability: 'available',
    framework_id: 'FR-TEMPORAL-001',
    history_semantics: 'Append-only snapshots.',
    events: [
      { event_id: 'event-1', event_type: 'baseline_snapshot', actor: 'migration', rationale: 'Initial captured state.', created_at: '2026-12-29 10:00:00', snapshot_sha256: 'a'.repeat(64), snapshot: { name: 'Temporal Test Tree', status: 'seed', notes: 'First recorded state.' } },
      { event_id: 'event-2', event_type: 'watered', actor: 'steward', rationale: 'New evidence was attached.', created_at: '2026-12-30 10:00:00', snapshot_sha256: 'b'.repeat(64), snapshot: { name: 'Temporal Test Tree', status: 'rooted', notes: 'Later recorded state.' } }
    ]
  };
  const bridgePage = `<!doctype html><html><body><script>
    const snapshot = ${JSON.stringify(snapshot)};
    const history = ${JSON.stringify(history)};
    window.addEventListener('message', event => {
      if (event.source !== window.parent) return;
      if (event.data?.type === 'LKI_GARDEN_SNAPSHOT_REQUEST_V1') {
        window.parent.postMessage({ type: 'HOSHI_GARDEN_SNAPSHOT_RESPONSE_V1', request_id: event.data.request_id, snapshot }, event.origin);
      }
      if (event.data?.type === 'LKI_GARDEN_HISTORY_REQUEST_V1') {
        window.parent.postMessage({ type: 'HOSHI_GARDEN_HISTORY_RESPONSE_V1', request_id: event.data.request_id, local_id: event.data.local_id, history }, event.origin);
      }
    });
  <\/script></body></html>`;
  await page.route('https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html', route =>
    route.fulfill({ status: 200, contentType: 'text/html', body: bridgePage })
  );
  await page.goto('/');
  const inspector = page.locator('#lumen-scene-inspector-content');
  await expect(inspector).toContainText('2 append-only event(s)');
  await expect(inspector).toContainText('baseline snapshot');
  await expect(inspector).toContainText('Later recorded state.');
  await inspector.getByRole('button', { name: /baseline snapshot/ }).click();
  await expect(inspector).toContainText('First recorded state.');
  await expect(inspector.locator('input[type="range"]')).toBeEnabled();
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

test('Garden companion can collapse and expand without replacing the existing Lumen conversation', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lumen-garden-collapse').click();
  await expect(page.locator('#lumen-garden-companion-content')).toBeHidden();
  await page.locator('#lumen-garden-companion-button').click();
  await expect(page.locator('#lumen-garden-companion-content')).toBeVisible();
  await expect(page.locator('#prompt-input')).toBeAttached();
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


test('switching standalone Garden Trees keeps history unavailable', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.LumenGardenScene?.mount));
  await page.evaluate(() => {
    const root = document.createElement('section');
    root.id = 'standalone-history-regression';
    document.body.appendChild(root);
    const scene = window.LumenGardenScene.mount(root, () => {
      throw new Error('Standalone history must not be requested');
    });
    scene.setSnapshot({
      contract: 'HOSHI_GARDEN_SCENE_BRIDGE_V1',
      authority: 'visualization_only',
      source: { system: 'hoshi-engine', mode: 'standalone_cache' },
      records: ['FR-TEST-A', 'FR-TEST-B'].map(id => ({
        source_ref: { system: 'hoshi-engine', local_id: id },
        label: id, plot: 'Test Plot', lifecycle_stage: 'seed'
      })),
      relationships: { availability: 'unavailable', items: null }
    });
  });
  const root = page.locator('#standalone-history-regression');
  await expect(root.locator('#lumen-scene-inspector-content')).toContainText('Recorded history is unavailable');
  await root.locator('#lumen-scene-record-list').getByRole('button', { name: /FR-TEST-B/ }).click();
  await expect(root.locator('#lumen-scene-inspector-content')).toContainText('Recorded history is unavailable');
  await expect(root.locator('#lumen-scene-inspector-content')).not.toContainText('Loading recorded growth events');
});


test('saved personal memory is available during continuation from recent conversation context', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.LUMEN_STATE.memories = [{
      id: 'M-CONTEXT-1',
      text: 'The user is investigating coastal ecology and tidal pool ecosystems.',
      created_at: '2026-12-31T00:00:00.000Z'
    }];
    window.LUMEN_STATE.chatHistory = [{
      role: 'user',
      content: 'Continue our discussion about coastal ecology and tidal pools.'
    }];
    window.__lumenCapturedSystemPrompt = '';
    window.queryModel = async (systemPrompt) => {
      window.__lumenCapturedSystemPrompt = systemPrompt;
      return { reply: 'Continuation test response.', engine: 'E2E MOCK' };
    };
  });

  await page.evaluate(() => window.continueThought());
  await expect.poll(() => page.evaluate(() => window.__lumenCapturedSystemPrompt))
    .toContain('The user is investigating coastal ecology and tidal pool ecosystems.');
  await expect(page.locator('#chat-log')).toContainText('Continuation test response.');
});


test('conversation context stays within a shared budget and preserves recent turn order', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const history = [];
    for (let index = 0; index < 40; index++) {
      history.push({ role: 'user', content: 'User turn ' + index + ' — ' + 'context '.repeat(500) });
      history.push({ role: 'assistant', content: 'Assistant turn ' + index + ' — ' + 'response '.repeat(500) });
    }
    window.LUMEN_STATE.chatHistory = history;
    const input = document.getElementById('prompt-input');
    input.value = 'Continue our current discussion.';
    let captured = null;
    window.queryModel = async (_systemPrompt, messages) => {
      captured = messages;
      return { reply: 'Bounded context response.', engine: 'E2E MOCK' };
    };
    return window.sendMessage().then(() => ({
      messages: captured,
      totalChars: captured.reduce((sum, message) => sum + message.content.length, 0)
    }));
  });

  expect(result.messages.length).toBeLessThanOrEqual(24);
  expect(result.totalChars).toBeLessThanOrEqual(36000);
  expect(result.messages[0].role).toBe('user');
  expect(result.messages.at(-1).content).toContain('Continue our current discussion.');
  expect(result.messages.at(-1).role).toBe('user');
  await expect(page.locator('#chat-log')).toContainText('Bounded context response.');
});
