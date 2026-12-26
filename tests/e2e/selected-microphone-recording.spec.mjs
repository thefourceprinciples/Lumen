import { test, expect } from '@playwright/test';

test('selected microphone recording is bounded, reviewable, explicitly submitted, and never auto-sent', async ({ page, context }) => {
  const pageErrors = [];
  let audioPayload = null;
  let transcriptionRequests = 0;
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', async dialog => {
    if (dialog.type() === 'prompt') await dialog.accept('');
    else await dialog.accept();
  });
  await context.grantPermissions(['microphone']);
  await page.route('http://127.0.0.1:5001/audio/config', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ provider: 'openai', configured: true, model: 'e2e-audio-model', available_providers: ['openai'] })
  }));
  await page.route('http://127.0.0.1:5001/audio/transcribe', async route => {
    transcriptionRequests += 1;
    audioPayload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'TRANSCRIBED_UNVERIFIED',
        audio_sha256: audioPayload.audio_sha256,
        provider: 'openai',
        model: 'e2e-audio-model',
        transcript: 'A test voice command for Lumen.'
      })
    });
  });

  await page.goto('/');
  const panel = page.locator('#lumen-sensory');
  await expect(panel).toBeAttached();
  await panel.locator('summary').click();

  await expect(panel.locator('[data-action="record-start"]')).toBeEnabled();
  await panel.locator('[data-action="record-start"]').click();
  await expect(panel.locator('[data-recording-status]')).toContainText('Recording from selected microphone');
  await page.waitForTimeout(700);
  await panel.locator('[data-action="record-stop"]').click();
  await expect(panel.locator('[data-audio-preview]')).toBeVisible();
  await expect(panel.locator('[data-action="record-submit"]')).toBeEnabled();
  expect(transcriptionRequests).toBe(0);

  await panel.locator('[data-action="record-submit"]').click();
  await expect.poll(() => transcriptionRequests).toBe(1);
  await expect(panel.locator('[data-transcript]')).toContainText('A test voice command for Lumen.');
  await expect(page.locator('#prompt-input')).toHaveValue(/A test voice command for Lumen/);
  expect(audioPayload.consent).toBe(true);
  expect(audioPayload.provider).toBe('openai');
  expect(audioPayload.audio_sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(['audio/webm', 'audio/mp4', 'audio/ogg']).toContain(audioPayload.media_type);
  await expect(panel.locator('[data-action="record-submit"]')).toBeDisabled();

  await panel.locator('[data-action="record-start"]').click();
  await expect(panel.locator('[data-recording-status]')).toContainText('Recording from selected microphone');
  await page.waitForTimeout(700);
  await panel.locator('[data-action="record-stop"]').click();
  await expect(panel.locator('[data-audio-preview]')).toBeVisible();
  await panel.locator('[data-action="record-discard"]').click();
  await expect(panel.locator('[data-audio-preview]')).toBeHidden();
  await expect(panel.locator('[data-action="record-submit"]')).toBeDisabled();
  expect(transcriptionRequests).toBe(1);
  expect(pageErrors).toEqual([]);
});
