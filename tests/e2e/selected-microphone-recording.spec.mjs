import { test, expect } from '@playwright/test';

test('visual evidence workflow captures, submits with explicit consent, reviews, revokes, and cleans up', async ({ page, context }) => {
  const pageErrors = [];
  const postedPayloads = [];
  const dialogs = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', async dialog => {
    dialogs.push(dialog.type());
    if (dialog.type() === 'prompt') {
      await dialog.accept(dialog.message().startsWith('Reason for revoking') ? 'Test revocation reason' : '');
    } else {
      await dialog.accept();
    }
  });

  await context.grantPermissions(['camera', 'microphone']);
  await page.route('http://127.0.0.1:5001/vision/config', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ provider: 'openai', configured: true, model: 'e2e-vision-model' })
  }));
  await page.route('http://127.0.0.1:5001/vision/interpret', async route => {
    const payload = route.request().postDataJSON();
    postedPayloads.push(payload);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'INTERPRETED_UNVERIFIED',
        image_sha256: payload.image_sha256,
        provider: 'openai',
        model: 'e2e-vision-model',
        interpretation: 'A test scene with a clearly visible object.'
      })
    });
  });

  let audioPayload = null;
  await page.route('http://127.0.0.1:5001/audio/config', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ provider: 'openai', configured: true, model: 'e2e-audio-model' })
  }));
  await page.route('http://127.0.0.1:5001/audio/transcribe', async route => {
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

  await expect(panel.locator('[data-action="interpret"]')).toBeDisabled();
  await expect(panel.locator('[data-camera-device] option').first()).toContainText('System default camera');
  await expect(panel.locator('[data-microphone-device] option').first()).toContainText('System default microphone');
  await panel.locator('[data-action="mic-test"]').click();
  await expect(panel.locator('[data-status]')).toContainText('Microphone stream active locally');
  await panel.locator('[data-action="mic-test"]').click();
  await expect(panel.locator('[data-status]')).toContainText('Microphone test stopped.');

  await expect(panel.locator('[data-action="record-start"]')).toBeEnabled();
  await panel.locator('[data-action="record-start"]').click();
  await expect(panel.locator('[data-recording-status]')).toContainText('Recording from selected microphone');
  await page.waitForTimeout(700);
  await panel.locator('[data-action="record-stop"]').click();
  await expect(panel.locator('[data-audio-preview]')).toBeVisible();
  await expect(panel.locator('[data-action="record-submit"]')).toBeEnabled();
  await panel.locator('[data-action="record-submit"]').click();
  await expect.poll(() => audioPayload).not.toBeNull();
  await expect(panel.locator('[data-transcript]')).toContainText('A test voice command for Lumen.');
  await expect(page.locator('#prompt-input')).toHaveValue(/A test voice command for Lumen/);
  expect(audioPayload.consent).toBe(true);
  expect(audioPayload.provider).toBe('openai');
  expect(audioPayload.audio_sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(['audio/webm', 'audio/mp4', 'audio/ogg']).toContain(audioPayload.media_type);
  await expect(panel.locator('[data-action="record-submit"]')).toBeDisabled();

  await panel.locator('[data-action="camera"]').click();
  await expect(panel.locator('video')).toBeVisible();
  await expect.poll(() => panel.locator('video').evaluate(video => video.videoWidth)).toBeGreaterThan(0);
  await expect(panel.locator('[data-action="capture"]')).toBeEnabled();

  await panel.locator('[data-action="capture"]').click();
  await expect(panel.locator('[data-evidence]')).toContainText('WITNESS_PRIMARY');
  await expect(panel.locator('[data-evidence]')).toContainText('Image SHA-256:');
  await expect(panel.locator('[data-action="interpret"]')).toBeEnabled();

  await panel.locator('[data-question]').fill('Describe only visible features.');
  await panel.locator('[data-action="interpret"]').click();
  await expect.poll(() => postedPayloads.length).toBe(1);
  await expect.poll(() => panel.locator('[data-evidence]').textContent()).toContain('SYNTHESIS_DERIVED');
  await expect(panel.locator('[data-evidence]')).toContainText('INTERPRETED_UNVERIFIED');
  await expect(panel.locator('[data-evidence]')).toContainText('A test scene with a clearly visible object.');
  expect(postedPayloads[0].consent).toBe(true);
  expect(postedPayloads[0].provider).toBe('openai');
  expect(postedPayloads[0].question).toBe('Describe only visible features.');
  expect(postedPayloads[0].image_sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(dialogs).toContain('confirm');

  await panel.locator('[data-actor]').fill('e2e-steward');
  await panel.locator('[data-rationale]').fill('Reviewed the unverified interpretation in this test.');
  await panel.locator('[data-decision]').selectOption('APPROVE');
  await panel.locator('[data-action="review"]').click();
  await expect(panel.locator('[data-history]')).toContainText('APPROVE');
  await expect(panel.locator('[data-history]')).toContainText('Review SHA-256:');

  await panel.locator('[data-action="revoke"]').click();
  await expect(panel.locator('[data-history]')).toContainText('REVOKED');
  await expect(panel.locator('[data-history]')).toContainText('Revocation SHA-256:');
  await expect(panel.locator('[data-history]')).toContainText('Test revocation reason');

  await panel.locator('[data-action="stop"]').click();
  await expect(panel.locator('video')).toBeHidden();
  await expect(panel.locator('[data-evidence]')).toContainText('No captured primary observation.');
  await expect(panel.locator('[data-history]')).toContainText('REVOKED');
  expect(pageErrors).toEqual([]);
});
