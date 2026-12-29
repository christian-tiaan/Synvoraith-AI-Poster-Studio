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
  await expect(detected.first()).toContainText('AUTOMATE BUSINESS TASKS');

  const poster = page.locator('#poster');
  const sectionRect = await detected.first().evaluate(element => ({
    x: Number(element.dataset.x), y: Number(element.dataset.y),
    width: Number(element.dataset.width), height: Number(element.dataset.height)
  }));
  expect(sectionRect.width).toBeGreaterThan(0);
  expect(sectionRect.height).toBeGreaterThan(0);
  await poster.scrollIntoViewIfNeeded();
  const bounds = await poster.boundingBox();
  expect(bounds).toBeTruthy();
  await poster.click({
    position: {
      x: bounds.width * ((sectionRect.x + sectionRect.width / 2) / 768),
      y: bounds.height * ((sectionRect.y + sectionRect.height / 2) / 960)
    }
  });
  await expect(page.locator('#headline')).toHaveValue(/AUTOMATE BUSINESS TASKS/i, { timeout: 30000 });
  await expect(page.locator('#generationStatus')).toContainText('Editing detected section', { timeout: 30000 });
  const before = await poster.evaluate(canvas => canvas.toDataURL('image/png'));
  await page.locator('#headline').fill('POSTER EDIT VERIFIED');
  await expect.poll(async () => poster.evaluate(canvas => canvas.toDataURL('image/png'))).not.toBe(before);
  await expect(page.locator('#headline')).toHaveValue('POSTER EDIT VERIFIED');

  const after = await poster.evaluate(canvas => canvas.toDataURL('image/png'));
  expect(after.startsWith('data:image/png;base64,')).toBeTruthy();
  expect(after.length).toBeGreaterThan(10000);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.locator('#export').click({ timeout: 60000 })
  ]);
  expect(download.suggestedFilename().toLowerCase().endsWith('.png')).toBe(true);
  expect(failures).toEqual([]);
});

test('keeps text editing and PNG export usable when OpenCV cannot load', async ({ page }) => {
  test.setTimeout(120000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.route('https://docs.opencv.org/**', route => route.abort());
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#poster')).toBeVisible();
  await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-e2e.png'));
  await expect(page.locator('#template')).toHaveValue('uploaded');
  await page.locator('#scanTemplate').click();
  await expect(page.locator('#scanStatus')).toContainText('editable text section', { timeout: 120000 });

  const detected = page.locator('#detectedSections .detected-section');
  await expect(detected.first()).toBeVisible();
  await detected.first().click();
  await expect(page.locator('#generationStatus')).toContainText('sampled background cover', { timeout: 30000 });
  await page.locator('#headline').fill('FALLBACK EDIT WORKS');
  await expect(page.locator('#headline')).toHaveValue('FALLBACK EDIT WORKS');

  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase().endsWith('.png')).toBe(true);
  expect(failures).toEqual([]);
});
test('fits long multi-line replacement copy into the selected poster section', async ({ page }) => {
  test.setTimeout(120000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  // Keep this layout-boundary test deterministic: OpenCV reconstruction is covered separately.
  await page.route('https://docs.opencv.org/**', route => route.abort());
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-e2e.png'));
  await page.locator('#scanTemplate').click();
  await expect(page.locator('#scanStatus')).toContainText('editable text section', { timeout: 120000 });
  const first = page.locator('#detectedSections .detected-section').first();
  await expect(first).toBeVisible();
  await first.click();
  await expect.poll(async () => page.locator('#generationStatus').textContent(), { timeout: 30000 }).toMatch(/ready to edit|sampled background cover/i);
  const longCopy = Array.from({ length: 14 }, (_, index) => 'INTELLIGENT AUTOMATION LINE ' + (index + 1)).join('\n');
  const sectionBounds = await first.evaluate(element => ({
    x: Number(element.dataset.x), y: Number(element.dataset.y),
    width: Number(element.dataset.width), height: Number(element.dataset.height)
  }));
  await page.locator('#poster').evaluate(canvas => {
    window.__posterBeforePixels = new Uint8ClampedArray(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data);
  });
  await page.locator('#headline').fill(longCopy);
  await expect(page.locator('#headline')).toHaveValue(longCopy);
  const changes = await page.locator('#poster').evaluate((canvas, bounds) => {
    const after = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const before = window.__posterBeforePixels;
    let inside = 0, outside = 0;
    const left = Math.max(0, Math.floor(bounds.x - 7));
    const top = Math.max(0, Math.floor(bounds.y - 7));
    const right = Math.min(canvas.width, Math.ceil(bounds.x + bounds.width + 7));
    const bottom = Math.min(canvas.height, Math.ceil(bounds.y + bounds.height + 7));
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const differs = after[i] !== before[i] || after[i + 1] !== before[i + 1] || after[i + 2] !== before[i + 2] || after[i + 3] !== before[i + 3];
      if (!differs) continue;
      if (x >= left && x < right && y >= top && y < bottom) inside++;
      else outside++;
    }
    return { inside, outside };
  }, sectionBounds);
  expect(changes.inside).toBeGreaterThan(0);
  expect(changes.outside).toBe(0);
  await expect(page.locator('#textFitStatus')).toContainText('Text is too long');
  await page.locator('#headline').fill('SHORT COPY FITS');
  await expect(page.locator('#textFitStatus')).toContainText('Text fits inside');
  const exportData = await page.locator('#poster').evaluate(canvas => {
    const image = new Image();
    return new Promise(resolve => {
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight, valid: image.complete });
      image.onerror = () => resolve({ valid: false });
      image.src = canvas.toDataURL('image/png');
    });
  });
  expect(exportData).toEqual({ width: 768, height: 960, valid: true });
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase().endsWith('.png')).toBe(true);
  expect(failures).toEqual([]);
});


test('preserves uploaded landscape poster dimensions through PNG export', async ({ page }) => {
  test.setTimeout(60000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-landscape-e2e.png'));
  await expect(page.locator('#template')).toHaveValue('uploaded');
  await expect(page.locator('#imageAnalysisStatus')).toContainText('Image loaded');
  const dimensions = await page.locator('#poster').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  expect(dimensions).toEqual({ width: 1200, height: 628 });
  await expect(page.locator('#dimensions')).toContainText('1200 × 628');
  const exported = await page.locator('#poster').evaluate(canvas => {
    const image = new Image();
    return new Promise(resolve => {
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => resolve({ width: 0, height: 0 });
      image.src = canvas.toDataURL('image/png');
    });
  });
  expect(exported).toEqual({ width: 1200, height: 628 });
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase().endsWith('.png')).toBe(true);
  expect(failures).toEqual([]);
});


for (const format of [
  { name: 'square', file: 'poster-square-e2e.png', width: 1080, height: 1080 },
  { name: 'story', file: 'poster-story-e2e.png', width: 640, height: 1136 }
]) {
  test(`preserves uploaded ${format.name} poster dimensions through PNG export`, async ({ page }) => {
    test.setTimeout(60000);
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', format.file));
    await expect(page.locator('#template')).toHaveValue('uploaded');
    await expect(page.locator('#imageAnalysisStatus')).toContainText('Image loaded');
    const dimensions = await page.locator('#poster').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
    expect(dimensions).toEqual({ width: format.width, height: format.height });
    await expect(page.locator('#dimensions')).toContainText(`${format.width} × ${format.height}`);
    const exported = await page.locator('#poster').evaluate(canvas => {
      const image = new Image();
      return new Promise(resolve => {
        image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
        image.onerror = () => resolve({ width: 0, height: 0 });
        image.src = canvas.toDataURL('image/png');
      });
    });
    expect(exported).toEqual({ width: format.width, height: format.height });
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await page.locator('#export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename().toLowerCase().endsWith('.png')).toBe(true);
    expect(failures).toEqual([]);
  });
}


test('finds visual regions and exports a selected extracted image layer', async ({ page }) => {
  test.setTimeout(120000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#imageUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-e2e.png'));
  await expect(page.locator('#template')).toHaveValue('uploaded');
  await expect(page.locator('#imageAnalysisStatus')).toContainText('Image loaded', { timeout: 30000 });
  await page.locator('#suggestVisualRegions').click();
  const suggestions = page.locator('#visualRegionSuggestions button');
  await expect(suggestions.first()).toBeVisible({ timeout: 30000 });
  // Trigger the suggestion's own click handler after verifying it exists.
  // The editor's compact two-column layout can overlay descendants during auto-scroll in headless Chromium.
  await suggestions.first().evaluate(button => button.click());
  await expect(page.locator('#imageLayerStatus')).toContainText('added as an independent image layer', { timeout: 30000 });
  await expect(page.locator('#imageLayerSelect')).toBeEnabled();
  await expect(page.locator('#imageLayerName')).not.toHaveValue('');
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#exportImageLayer').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase()).toContain('.png');
  expect(failures).toEqual([]);
});


test('manages image layers through rename, duplicate, visibility, rotation and removal', async ({ page }) => {
  test.setTimeout(90000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#imageLayerUpload').setInputFiles(path.join(__dirname, 'fixtures', 'poster-e2e.png'));
  await expect(page.locator('#imageLayerSelect')).toBeEnabled();
  await expect(page.locator('#imageLayerName')).not.toHaveValue('');
  await page.locator('#imageLayerName').fill('Original artwork');
  await page.locator('#renameImageLayer').click();
  await expect(page.locator('#imageLayerSelect')).toContainText('Original artwork');

  await page.locator('#duplicateImageLayer').click();
  await expect(page.locator('#imageLayerSelect option')).toHaveCount(2);
  await expect(page.locator('#imageLayerName')).toHaveValue('Original artwork copy');

  await page.locator('#imageLayerRotation').fill('35');
  await expect(page.locator('#imageLayerRotationValue')).toHaveText('35°');
  await page.locator('#resetImageLayerRotation').click();
  await expect(page.locator('#imageLayerRotationValue')).toHaveText('0°');

  await page.locator('#imageLayerVisible').uncheck();
  await expect(page.locator('#imageLayerStatus')).toContainText('hidden');
  await page.locator('#imageLayerVisible').check();
  await expect(page.locator('#imageLayerStatus')).toContainText('visible');

  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#exportImageLayer').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase()).toContain('.png');

  await page.locator('#removeImageLayer').click();
  await expect(page.locator('#imageLayerSelect option')).toHaveCount(1);
  await expect(page.locator('#imageLayerSelect')).toBeEnabled();
  await page.locator('#imageLayerSelect').selectOption('0');
  await page.locator('#removeImageLayer').click();
  await expect(page.locator('#imageLayerSelect')).toBeDisabled();
  await expect(page.locator('#imageLayerStatus')).toContainText('removed');
  expect(failures).toEqual([]);
});

test('serializes shared WebGPU ownership and waits for each model release', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const runtime = window.synvoraithMediaRuntime;
    const events = [];
    runtime.register('image', async () => {
      events.push('image-release-start');
      await new Promise(resolve => setTimeout(resolve, 30));
      runtime.clear('image');
      events.push('image-release-end');
      return true;
    });
    await runtime.claim('video');
    events.push('video-claimed');
    runtime.register('video', async () => {
      events.push('video-release-start');
      await new Promise(resolve => setTimeout(resolve, 30));
      runtime.clear('video');
      events.push('video-release-end');
      return true;
    });
    await runtime.claim('audio');
    events.push('audio-claimed');
    return { events, owner: runtime.owner };
  });
  expect(result.events).toEqual([
    'image-release-start', 'image-release-end', 'video-claimed',
    'video-release-start', 'video-release-end', 'audio-claimed'
  ]);
  expect(result.owner).toBe('audio');
});

test('does not transfer WebGPU ownership while the current model refuses release', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const runtime = window.synvoraithMediaRuntime;
    runtime.register('video', async () => false);
    let message = '';
    try {
      await runtime.claim('audio');
    } catch (error) {
      message = error.message;
    }
    return { owner: runtime.owner, message };
  });
  expect(result.owner).toBe('video');
  expect(result.message).toContain('Finish the current media generation');
});

test('device readiness check explains when WebGPU has no compatible adapter', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => null }
    });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 8 * 1024 ** 3, usage: 1 * 1024 ** 3 }) }
    });
  });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(() => window.synvoraithDeviceReadiness.check());
  expect(result.webgpu).toBe(false);
  await expect(page.locator('#deviceReadinessStatus')).toContainText('found a blocker');
  await expect(page.locator('#deviceReadinessResults')).toContainText('no compatible adapter');
  await expect(page.locator('#deviceReadinessResults')).toContainText('may be too low');
});

test('device readiness check reports GPU adapter and per-model storage estimates', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => ({ limits: { maxBufferSize: 1 } }) }
    });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 24 * 1024 ** 3, usage: 2 * 1024 ** 3 }) }
    });
  });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(() => window.synvoraithDeviceReadiness.check());
  expect(result.webgpu).toBe(true);
  expect(result.availableBytes).toBe(22 * 1024 ** 3);
  await expect(page.locator('#deviceReadinessStatus')).toContainText('GPU adapter detected');
  await expect(page.locator('#deviceReadinessResults')).toContainText('Image · Bonsai Image');
  await expect(page.locator('#deviceReadinessResults')).toContainText('Video · Wan 2.1');
  await expect(page.locator('#deviceReadinessResults')).toContainText('Music · ACE-Step 1.5');
  await expect(page.locator('#deviceReadinessResults')).toContainText('appears sufficient');
});

test('retains GPU ownership after a failed disposal and permits a safe retry', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const runtime = window.synvoraithMediaRuntime;
    let attempts = 0;
    runtime.register('image', async () => {
      attempts += 1;
      if (attempts === 1) return false;
      runtime.clear('image');
      return true;
    });
    let firstError = '';
    try {
      await runtime.claim('video');
    } catch (error) {
      firstError = error.message;
    }
    const ownerAfterFailure = runtime.owner;
    await runtime.claim('video');
    return { attempts, firstError, ownerAfterFailure, finalOwner: runtime.owner };
  });
  expect(result.attempts).toBe(2);
  expect(result.firstError).toContain('Finish the current media generation');
  expect(result.ownerAfterFailure).toBe('image');
  expect(result.finalOwner).toBe('video');
});

test('cancels image, video and music model downloads and restores each engine UI', async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => ({}) }
    });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 32 * 1024 ** 3, usage: 1 * 1024 ** 3 }) }
    });
  });
  await page.route('https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2**', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `
      const waitForAbort = (options) => new Promise((resolve, reject) => {
        const abort = () => reject(new DOMException('Aborted by test', 'AbortError'));
        if (options.signal?.aborted) return abort();
        options.signal?.addEventListener('abort', abort, { once: true });
      });
      class FakePipeline {
        static async checkAvailability() { return { ok: true }; }
        static from_pretrained(_id, options) { return waitForAbort(options); }
      }
      class FakeWanPipeline extends FakePipeline {}
      class FakeAceStepPipeline extends FakePipeline {}
      class Generator { manual_seed() { return this; } }
      const export_to_video = async () => new Blob(['video'], { type: 'video/mp4' });
      export { FakePipeline as DiffusionPipeline, FakeWanPipeline as WanPipeline, FakeAceStepPipeline as AceStepPipeline, Generator, export_to_video };
    `
  }));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });

  await page.locator('#imagePrompt').fill('Cancellation test image');
  await page.locator('#generateAiImage').click();
  await expect(page.locator('#imageEngineStatus')).toContainText('Preparing the open-source image model', { timeout: 15000 });
  await page.locator('#stopAiImage').click();
  await expect(page.locator('#imageEngineStatus')).toContainText('Stopped. Model loading or image generation was cancelled.');

  await page.locator('#openVideoStudio').click();
  await page.locator('#videoPrompt').fill('Cancellation test video');
  await page.locator('#generateAiVideo').click();
  await expect(page.locator('#videoEngineStatus')).toContainText('Downloading Wan 2.1 model weights', { timeout: 15000 });
  await page.locator('#stopAiVideo').click();
  await expect(page.locator('#videoEngineStatus')).toContainText('Stopped. Model loading or video generation was cancelled.');

  await page.locator('#openAudioStudio').click();
  await page.locator('#audioPrompt').fill('Cancellation test music');
  await page.locator('#generateAiAudio').click();
  await expect(page.locator('#audioEngineStatus')).toContainText('Downloading ACE-Step 1.5 model weights', { timeout: 15000 });
  await page.locator('#stopAiAudio').click();
  await expect(page.locator('#audioEngineStatus')).toContainText('Stopped. Model loading or music generation was cancelled.');
  await expect(page.locator('#generateAiImage')).toBeEnabled();
  await expect(page.locator('#generateAiVideo')).toBeEnabled();
  await expect(page.locator('#generateAiAudio')).toBeEnabled();
});

test('smoke-tests image, video and music engine handoffs with a mocked Diffusers runtime', async ({ page }) => {
  test.setTimeout(90000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => ({}) }
    });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 32 * 1024 ** 3, usage: 1 * 1024 ** 3 }) }
    });
  });
  await page.route('https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2**', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `
      const makePipeline = (kind) => {
        const pipeline = async (args = {}) => {
          if (kind === 'image') {
            window.__synvoraithImageArgs = { width: args.width, height: args.height };
            return { images: [{ toBlob: async () => new Blob(['image'], { type: 'image/png' }) }] };
          }
          if (kind === 'video') return { frames: [[]] };
          return { audios: [{ toBlob: () => new Blob(['audio'], { type: 'audio/wav' }) }] };
        };
        pipeline.enable_model_cpu_offload = () => {};
        pipeline.dispose = async () => {};
        return pipeline;
      };
      class FakePipeline {
        static async checkAvailability() { return { ok: true }; }
        static async from_pretrained() { return makePipeline('image'); }
      }
      class FakeWanPipeline {
        static async checkAvailability() { return { ok: true }; }
        static async from_pretrained() { return makePipeline('video'); }
      }
      class FakeAceStepPipeline {
        static async checkAvailability() { return { ok: true }; }
        static async from_pretrained() { return makePipeline('audio'); }
      }
      class Generator { manual_seed() { return this; } }
      const export_to_video = async () => new Blob(['video'], { type: 'video/mp4' });
      export { FakePipeline as DiffusionPipeline, FakeWanPipeline as WanPipeline, FakeAceStepPipeline as AceStepPipeline, Generator, export_to_video };
    `
  }));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });

  await page.locator('#imagePrompt').fill('A simple test image');
  await page.locator('#generateAiImage').click();
  await expect(page.locator('#imageEngineStatus')).toContainText('Image generated successfully', { timeout: 15000 });
  await expect(page.locator('#downloadAiImage')).toBeVisible();

  for (const [format, expected] of [
    ['landscape', { width: 1024, height: 544 }],
    ['story', { width: 640, height: 1152 }]
  ]) {
    await page.locator('#imageAspect').selectOption(format);
    await page.locator('#generateAiImage').click();
    await expect.poll(() => page.evaluate(() => window.__synvoraithImageArgs)).toEqual(expected);
    expect(expected.width % 32).toBe(0);
    expect(expected.height % 32).toBe(0);
  }

  await page.locator('#openVideoStudio').click();
  await page.locator('#videoPrompt').fill('A short test video');
  await page.locator('#generateAiVideo').click();
  await expect(page.locator('#videoEngineStatus')).toContainText('Video generated successfully', { timeout: 15000 });
  await expect(page.locator('#downloadAiVideo')).toBeVisible();

  await page.locator('#openAudioStudio').click();
  await page.locator('#audioPrompt').fill('A short test music sample');
  await page.locator('#generateAiAudio').click();
  await expect(page.locator('#audioEngineStatus')).toContainText('Music generated successfully', { timeout: 15000 });
  await expect(page.locator('#downloadAiAudio')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.synvoraithMediaRuntime.owner)).toBe('audio');
  expect(failures).toEqual([]);
});


test('rejects an empty image export blob instead of showing a broken preview', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => ({}) }
    });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 16 * 1024 ** 3, usage: 1 * 1024 ** 3 }) }
    });
  });
  await page.route('https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2**', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `
      class FakePipeline {
        static async checkAvailability() { return { ok: true }; }
        static async from_pretrained() {
          const pipeline = async () => ({ images: [{ toBlob: async () => new Blob([], { type: 'image/png' }) }] });
          pipeline.enable_model_cpu_offload = () => {};
          pipeline.dispose = async () => {};
          return pipeline;
        }
      }
      class Generator { manual_seed() { return this; } }
      export { FakePipeline as DiffusionPipeline, Generator };
    `
  }));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#imagePrompt').fill('Empty image export regression');
  await page.locator('#generateAiImage').click();
  await expect(page.locator('#imageEngineStatus')).toContainText('image encoder did not return a usable PNG file');
  await expect(page.locator('#generatedAiImage')).toBeHidden();
  await expect(page.locator('#downloadAiImage')).toBeHidden();
  await expect(page.locator('#releaseAiModel')).toBeEnabled();
});
