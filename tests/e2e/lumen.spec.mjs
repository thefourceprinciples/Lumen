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


test('Garden-first landing renders a native provenance-aware Hoshi scene and preserves Lumen capabilities', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('**/hoshi-engine/data/almanac.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      updated_at: '2026-12-30T20:00:00Z',
      entries: [
        {
          id: 'ALM-TEST-001',
          timestamp: '2026-12-29T10:00:00Z',
          source: 'hoshi-autonomous',
          topic: 'Coastal archive <img id="garden-xss-proof" src=x onerror="window.__gardenXss=true">',
          sha256: 'a'.repeat(64),
          status: 'VERIFIED',
          synthesis: 'A test synthesis with <script>window.__gardenXss=true</script> kept as literal text.',
          witnesses: [{ catalog: 'OpenAlex-T1', title: 'Test witness', year: '2025', url: 'https://example.org/source' }]
        },
        {
          id: 'ALM-TEST-002',
          timestamp: '2026-12-28T10:00:00Z',
          source: 'civic-sweep',
          topic: 'Civic stewardship record',
          status: 'QUARANTINED',
          synthesis: 'Quarantined source status must remain visible.',
          witnesses: []
        }
      ]
    })
  }));
  await page.goto('/');
  await expect(page.locator('#lumen-garden-experience')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A place for knowledge to grow.' })).toBeVisible();
  await expect(page.locator('#lumen-garden-renderer')).toBeVisible();
  await expect(page.locator('#lumen-hoshi-garden-frame')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open full Garden ↗' })).toHaveAttribute('target', '_blank');
  await expect(page.locator('.lumen-garden-record-grid .lumen-garden-record')).toHaveCount(2);
  await expect(page.locator('#lumen-garden-scene-status')).toContainText('2 records');
  await expect(page.locator('.lumen-garden-plot-title').filter({ hasText: 'ZONE-200 — Research & Models' })).toBeVisible();
  await expect(page.locator('.lumen-garden-plot-title').filter({ hasText: 'ZONE-300 — Governance & Market' })).toBeVisible();
  await expect(page.locator('#garden-xss-proof')).toHaveCount(0);
  await page.getByRole('button', { name: /ALM-TEST-001/ }).click();
  await expect(page.locator('.lumen-garden-record-detail')).toContainText('Hoshi synthesis');
  await expect(page.locator('.lumen-garden-record-detail')).toContainText('Open source');
  await expect(page.locator('.lumen-garden-synthesis')).toContainText('<script>');
  await expect(page.locator('#lumen-garden-companion-content #lumen-research-desk')).toBeVisible();
  await expect(page.locator('#lumen-garden-companion-content #chat-log')).toBeAttached();
  await expect(page.locator('#lumen-legacy-observatory')).not.toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Lumen model' }).click();
  await expect(page.locator('#lumen-legacy-observatory')).toHaveAttribute('open', '');
  await expect(page.locator('#avatar-stage')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('Garden snapshot failure is explicit and retry recovers without claiming archive state', async ({ page }) => {
  let attempts = 0;
  await page.route('**/hoshi-engine/data/almanac.json*', route => {
    attempts += 1;
    if (attempts === 1) return route.fulfill({ status: 503, body: 'Unavailable' });
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        updated_at: '2026-12-30T20:00:00Z',
        entries: [{
          id: 'ALM-RETRY-001',
          topic: 'Recovered Garden record',
          status: 'VERIFIED',
          synthesis: 'Recovered from the published snapshot.',
          witnesses: []
        }]
      })
    });
  });
  await page.goto('/');
  await expect(page.locator('.lumen-garden-fallback')).toContainText('snapshot could not be loaded');
  await expect(page.locator('.lumen-garden-fallback')).toContainText('does not establish whether Hoshi');
  await page.getByRole('button', { name: 'Retry loading snapshot' }).click();
  await expect(page.locator('.lumen-garden-record-grid .lumen-garden-record')).toHaveCount(1);
  await expect(page.locator('#lumen-garden-scene-status')).toContainText('1 records');
  expect(attempts).toBe(2);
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
