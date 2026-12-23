const { test, expect } = require('@playwright/test');
const path = require('path');

test('upload, OCR scan, select, edit and export an uploaded poster', async ({ page }) => {
  test.setTimeout(120000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#poster')).toBeVisible();
  await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-e2e.png'));
  await expect(page.locator('#template')).toHaveValue('uploaded');
  await expect(page.locator('#imageAnalysisStatus')).toContainText('Image loaded');

  await page.locator('#scanTemplate').click();
  await expect(page.locator('#scanStatus')).toContainText('editable text section', { timeout: 120000 });
  const detected = page.locator('#detectedSections .detected-section');
  await expect(detected.first()).toBeVisible();
  await expect(detected.first()).toContainText('INTELLIGENT WORKFLOWS');

  const poster = page.locator('#poster');
  await poster.scrollIntoViewIfNeeded();
  const bounds = await poster.boundingBox();
  expect(bounds).toBeTruthy();
  // Click the known OCR text location on the poster itself, not the detected-text list.
  await poster.click({ position: { x: bounds.width * (350 / 768), y: bounds.height * (540 / 960) } });
  await expect(page.locator('#headline')).toHaveValue(/INTELLIGENT WORKFLOWS/i, { timeout: 30000 });
  await expect(page.locator('#generationStatus')).toContainText('Editing detected section', { timeout: 30000 });
  const before = await page.locator('#poster').evaluate(canvas => canvas.toDataURL('image/png'));
  await page.locator('#headline').fill('POSTER EDIT VERIFIED');
  await expect.poll(async () => page.locator('#poster').evaluate(canvas => canvas.toDataURL('image/png'))).not.toBe(before);
  const after = await page.locator('#poster').evaluate(canvas => canvas.toDataURL('image/png'));
  expect(after.startsWith('data:image/png;base64,')).toBeTruthy();
  expect(after.length).toBeGreaterThan(10000);

  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/i);
  expect(failures).toEqual([]);
});
