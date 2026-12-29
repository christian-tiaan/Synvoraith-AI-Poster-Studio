# Physical-device validation — Synvoraith AI Media Studio

This checklist is for validating the real browser inference engines on a physical computer. Passing CI tests proves editor logic and mocked engine states; it does **not** prove that a particular GPU can load or run these multi-gigabyte pipelines.

## Before testing

## 0. Open the feature branch on Windows (PowerShell)

The GitHub Pages URL above follows the production `main` branch. This feature branch is not visible there until it is deliberately merged and published. To preview this branch without changing production:

1. Install Git and Python 3 if they are not already available.
2. Open PowerShell and run:

```powershell
git clone --branch feature/synvoraith-media-studio https://github.com/christian-tiaan/Synvoraith-AI-Poster-Studio.git
Set-Location .\Synvoraith-AI-Poster-Studio
py -m http.server 4173
```

3. Keep that PowerShell window open and visit `http://localhost:4173/` in a current Chrome or Edge desktop browser.
4. Select **Check device readiness** before attempting a model download.
5. To stop the local server, return to PowerShell and press `Ctrl+C`.

If you already cloned the repository, update the feature branch instead:

```powershell
git fetch origin
git switch feature/synvoraith-media-studio
git pull
py -m http.server 4173
```

This is a local preview only. It does not publish files to GitHub Pages, merge the pull request, or deploy a hosted service. Do not use the production GitHub Pages URL to judge whether unmerged feature-branch changes are live.

- Use the development branch `feature/synvoraith-media-studio` in a local checkout or a temporary preview. Do not use this checklist as approval to merge or publish.
- Use a current Chrome or Edge desktop browser on an HTTPS origin (GitHub Pages is HTTPS). WebGPU is restricted to secure contexts in supported browsers.
- Connect the computer to power, close GPU-heavy applications, and ensure enough free disk/browser storage for the selected model plus temporary working files.
- Keep one model active at a time. The app's model sizes are approximate downloads, not estimates of total RAM or VRAM required.

### Model download sizes

| Engine | Model | Approximate download | Expected export |
|---|---|---:|---|
| Image | Bonsai Image | 3.9 GB | PNG |
| Video | Wan 2.1 1.3B | 6.7 GB | MP4 |
| Music | ACE-Step 1.5 XL Turbo | 10.8 GB | WAV |

Do not attempt all three first downloads at once. Start with the image engine, then test video and music separately.

## 1. Record the device baseline

1. Open the app in Chrome or Edge.
2. Select **Check device readiness**.
3. Record whether the page is a secure context, whether a WebGPU adapter was returned, and the reported storage estimate.
4. Open `chrome://gpu` (Chrome) or `edge://gpu` (Edge). Record the WebGPU status and GPU/driver details shown by the browser.
5. In browser settings, confirm hardware/graphics acceleration is enabled, then relaunch if you changed it.

Important: an adapter being returned does not prove that the model fits in GPU memory. Browser storage quota is also advisory and is not a guarantee that a download or model load will succeed. Chrome's troubleshooting guide describes common causes of missing adapters, including disabled acceleration, unsupported hardware, blocklisting, and GPU-process crashes: https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips

## 2. Image engine

- Select Image Generation and use the smallest/lowest-cost supported settings exposed by the current UI.
- Start the first model load and allow the initial download to complete. Record the download outcome and approximate time.
- Generate one simple image with a short prompt. Confirm that a preview appears and that the browser remains responsive.
- Export the result as PNG and open the downloaded file to verify it is not empty or corrupt.
- Start another generation and use **Stop** while inference is active. Confirm the UI returns to an idle/recoverable state.
- Switch away from the image engine only after its release completes; then return and confirm it can load again without a stale busy state.

## 3. Video engine

- Confirm the image engine has released its model before loading video.
- Choose the lowest-demand preview mode available.
- Load Wan 2.1 and run a short, simple text-to-video prompt.
- Confirm the generated preview plays, then export MP4 and open the file in a local media player.
- Repeat once with **Stop** during loading or generation. Confirm the task stops and the UI can be used again.
- Note any out-of-memory errors, device-loss messages, long stalls, or browser tab crashes.

## 4. Music engine

- Confirm the video engine has released its model before loading music.
- Use a short prompt and a short duration if the UI offers duration controls.
- Load ACE-Step and generate a short music sample.
- Confirm audio playback works, export WAV, and open the file in a local audio player.
- Test **Stop** during loading or generation and confirm the interface recovers.

## 5. Cross-engine lifecycle checks

- Load one engine, generate once, switch to another engine, and verify the previous model is released before the next claims the GPU.
- Repeat the sequence in both directions for image/video/music where practical.
- Refresh the page after a successful export and verify the app starts in a clean state.
- Use browser Back/Forward once to exercise page lifecycle restoration; confirm the restored page remains usable.
- Watch DevTools Console for uncaught errors and Network for failed model/config/weight downloads. Do not share private browser data, cookies, or tokens in a report.

## 6. Record results

Copy this template into your test notes and fill it in. Mark **Not tested** rather than guessing.

```text
Date:
App commit / branch:
OS and version:
Browser and version:
CPU:
GPU model:
GPU driver:
RAM:
Free disk space before test:
Readiness preflight: Pass / Fail
chrome://gpu or edge://gpu WebGPU status:

IMAGE
Model load/download: Pass / Fail / Not tested
Generation: Pass / Fail / Not tested
PNG opens: Pass / Fail / Not tested
Stop/recovery: Pass / Fail / Not tested
Notes / exact error:

VIDEO
Model load/download: Pass / Fail / Not tested
Generation: Pass / Fail / Not tested
MP4 opens: Pass / Fail / Not tested
Stop/recovery: Pass / Fail / Not tested
Notes / exact error:

MUSIC
Model load/download: Pass / Fail / Not tested
Generation: Pass / Fail / Not tested
WAV opens: Pass / Fail / Not tested
Stop/recovery: Pass / Fail / Not tested
Notes / exact error:

Cross-engine release/switching: Pass / Fail / Not tested
Browser refresh and Back/Forward: Pass / Fail / Not tested
Overall: Pass / Partial / Fail
```

## Troubleshooting

- **No `navigator.gpu` / readiness says WebGPU unavailable:** verify HTTPS, update the browser, and check hardware acceleration. Chrome's official guide: https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips
- **Adapter is null:** inspect `chrome://gpu` or `edge://gpu`, check graphics acceleration and driver updates, and restart the browser. An adapter can be unavailable even when the API exists.
- **Model download fails:** check free storage, network stability, browser download/cache restrictions, and DevTools Network errors. Retry one engine at a time.
- **Out of memory / device lost / tab crash:** stop generation, reload the page, and test a smaller mode if offered. Do not assume a larger storage quota fixes GPU-memory limits.
- **Do not enable experimental/unsafe browser flags as the normal user fix.** Only consider platform-specific flags for controlled development diagnosis after reviewing the browser vendor's warnings.

## Acceptance criteria

A model engine is considered physically validated only when its model loads on the target device, a real generation completes, the exported file opens correctly, Stop/recovery works, and switching/releasing does not leave the app stuck. Record each engine separately. A passing image test does not imply video or music will fit on the same device.

This is a manual device-validation guide, not a claim that any hardware test has already passed.
