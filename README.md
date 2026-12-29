# Synvoraith AI Media Studio

A free, browser-based creative workspace for poster creation and editing, with a unified product structure for image, video, and audio generation. The interface uses Synvoraith's dark visual identity with warm orange accents.

## Production Media Studio

https://christian-tiaan.github.io/Synvoraith-AI-Poster-Studio/

This GitHub Pages URL serves the production `main` branch. Unmerged feature-branch work is not shown there. To preview the development branch entirely through GitHub Codespaces (no local installation or local server), follow [DEVICE-VALIDATION.md](DEVICE-VALIDATION.md).

## Product modules

- **Poster Studio — available:** topic-based graphic composition, supplied templates, OCR-assisted text replacement, editable image layers, background cleanup tools, preview, and PNG export.
- **AI Image Generation — implemented, hardware-dependent:** Diffusers.js loads the Apache-2.0 Bonsai Image model in the browser using WebGPU. The model download is about 3.9 GB; first use requires sufficient browser storage, GPU memory and a compatible Chrome/Edge browser. Generation is local to the device after model weights are fetched. Stop cancels both an active download and an active generation. The existing poster renderer remains a separate editable graphic-composition tool.
- **AI Video Generation — implemented, hardware-dependent:** Wan 2.1 1.3B runs text-to-video in the browser with WebGPU and exports MP4. Preview mode uses a smaller frame size and shorter clip; standard mode is more demanding. The model download is about 6.7 GB. Stop cancels loading or generation.
- **AI Music Generation — implemented, hardware-dependent:** ACE-Step 1.5 XL Turbo runs text-to-music with optional lyrics and exports WAV. The model download is about 10.8 GB. Stop cancels loading or generation. This is music/song generation, not text-to-speech or isolated sound-effect generation.

The product navigation is unified. Image, video and music generation use actual open-source diffusion pipelines through Diffusers.js. They run locally in the browser after model weights are downloaded; they are not hosted cloud generation services.

## Free-first integration constraints

- No paid APIs, subscriptions, trials, MuAPI, or Flux dependency.
- Prefer open-source models and browser/local execution where practical. The image engine uses Hugging Face Diffusers.js and the Bonsai Image model; see their model and library licenses before commercial distribution.
- Treat device GPU and browser storage as hard constraints: GitHub Pages serves the app, while inference runs on the visitor's WebGPU-compatible device. First-use model downloads range from 3.9 GB to 10.8 GB. Only one large media model is kept active at a time, and the app releases it before loading another.
- Keep generation-provider adapters separate from the poster editor so an engine can be replaced without rewriting the creative workspace.
- Models and library are separately licensed. The selected image/video/music model licenses are Apache 2.0, Apache 2.0, and MIT respectively; re-check upstream model cards before commercial distribution.

- **Device readiness preflight:** the media workspace includes a browser-side WebGPU adapter and storage-quota check before users download multi-gigabyte model weights. This is advisory only: browser APIs do not expose a reliable free-GPU-memory estimate, and the model-specific `checkAvailability` check still runs immediately before loading.

## Physical-device validation

Use the [physical-device validation checklist](DEVICE-VALIDATION.md) to test real WebGPU model downloads, image/video/music inference, exports, cancellation, and GPU resource release on a compatible computer. Automated CI does not substitute for this hardware validation.

## Upstream model licenses and attribution

The currently selected upstream repositories identify these licenses:

- **Image:** [Bonsai Image](https://huggingface.co/prism-ml/bonsai-image-ternary-4B-mlx-2bit) — Apache 2.0. Prism ML's [NOTICE](https://huggingface.co/prism-ml/bonsai-image-ternary-4B-mlx-2bit/blob/main/NOTICE.md) says public deployments or redistributions would be appreciated to include: “Created using Bonsai Image by Prism ML.”
- **Video:** [Wan 2.1 T2V 1.3B Diffusers](https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B-Diffusers) — Apache 2.0.
- **Music:** [ACE-Step 1.5 XL Turbo Diffusers](https://huggingface.co/ACE-Music/acestep-v15-xl-turbo-diffusers) — MIT for the ACE-Step weights; its bundled Qwen3-Embedding text encoder is identified as Apache 2.0.
- **Runtime:** [Hugging Face Diffusers.js](https://github.com/huggingface/diffusers.js) — Apache 2.0; the project notes separate MIT licensing for its GGUF decoders and IQ tables.

These are upstream metadata and notices, not legal advice or a blanket clearance for every future model, adapter, asset, or use case. Keep model cards, notices, attribution, and the exact runtime version with each release; re-check them before commercial distribution or changing a model.

## Create a poster

- Enter a topic, headline, supporting message, footer, and visual concept.
- Choose portrait, square, landscape, or story dimensions.
- Select a layout and theme, then generate a browser-rendered graphic.
- Export the result as a PNG.
- No account, paid API, API key, or local server is required.

The built-in poster generator creates editable graphic compositions with topic-aware motifs. The separate AI Image Generation module uses an actual diffusion model and requires WebGPU. The model's first download is several gigabytes; this is not a hosted or instant cloud service.

## Poster concept to AI artwork handoff

After building the designer-grade prompt, select **Generate AI artwork from this concept** to send a separate visual-only prompt into the browser AI image generator. The handoff carries the poster topic, visual concept, selected design grammar, palette, and matching aspect ratio, while explicitly excluding words and logos from the generated artwork. This is intentional: image models can render typography inaccurately, so add the exact headline, supporting copy, and brand details as editable poster elements in the Poster Studio after using the generated artwork as the background.

## Designer-grade visual grammar prompt builder

The **Create a poster from a topic** panel now includes 30 visual grammar styles adapted from the open-source [poster-generator-skill](https://github.com/howardz27/poster-generator-skill). Choose a style, enter the topic and exact poster copy, then select **Build designer-grade image prompt**. The builder combines the selected style's visual characteristics with a topic-specific visual concept, palette, composition, information hierarchy, aspect ratio, and verbatim-copy guardrails. Select **Copy image-generation prompt** to copy the full prompt to the clipboard. If the browser blocks clipboard access, the editor selects the prompt so you can press Ctrl+C. Paste it into an image-generation tool to render the artwork.

This integration is a design-direction and prompt-building workflow. It does not bundle the upstream skill's external image-generation backend or turn this free static site into a text-to-image model. The existing in-browser/Pillow generator remains a local graphic-composition renderer; use an image-generation backend separately to render the prompt as photorealistic or richly illustrated artwork.

## Edit a supplied poster template

Six supplied poster templates are available: Cybersecurity, Build Your Own LLM, Edge AI, two Image Processing designs, and Offline Voice Translator. You can also upload your own PNG, JPG, or WebP poster.

1. Choose a supplied template or upload your poster.
2. Select **Scan poster & detect text**. Tesseract.js runs OCR in the browser and finds text blocks and word bounding boxes. The scanner scales small images up (up to 2×) and large images down (to a maximum side of about 2,400 pixels) for OCR, then maps both detected text rectangles and word boxes back to the original image coordinates.
3. Select a detected block from the list or click its highlighted area on the poster. You can also focus the poster preview and use the arrow keys to move between detected sections, then press Enter to edit the selected section.
4. The editor uses OpenCV.js in the browser to identify lettering pixels and apply Telea inpainting to reconstruct the background.
5. Replace the extracted wording, adjust font size, colour, alignment, position, and edge feathering.
6. Repeat for other sections, preview the poster, and download the PNG.

The original poster image is not sent to a paid image API. OCR and inpainting run in the visitor's browser using open-source libraries loaded from public CDNs. OCR works best with readable, high-contrast lettering; the scanner currently uses English recognition.

### Important reconstruction limits

This is classical image inpainting, not generative AI. It estimates missing pixels from nearby image areas. It can work well on relatively plain or gently textured backgrounds, but may leave artifacts on intricate patterns, gradients, detailed illustrations, shadows, or lettering that overlaps artwork. OCR can also miss or merge text. For visual assets, **Find visual regions automatically** analyses local edge density and contrast to suggest candidate crop rectangles. Choose a suggestion to add it as an independent image layer, then inspect and adjust it. This is a heuristic region finder, not semantic object segmentation: it does not reliably identify an entire logo, person, or product, and suggested crops may include nearby text or background. Selected image layers can also be exported independently with **Export selected layer as transparent PNG**. The export keeps the layer's current rotation, horizontal/vertical flips, and opacity, and trims the output to the rotated layer bounds. This is useful for saving an extracted logo, icon, or visual element separately from the full poster. For image layers with a plain, reasonably uniform background, **Click to sample background** lets you click a background pixel inside the selected image layer, then flood-fills connected pixels similar to that sample. For more varied images, the layer panel also includes **Mark subject** and **Mark background**. Paint several short strokes over representative subject and background colours, use **Undo last mark** to remove the most recent sample or **Clear marks** to start again, then choose **Apply assisted separation**. The browser compares each pixel with the sampled colour groups and their positions, then creates a soft alpha cutout. The **Edge softness** slider controls the width of the alpha transition: lower values keep the boundary crisper, while higher values create a broader, softer fade. It is a feathering control, not hair matting or semantic edge detection. The **Remove tiny fragments** slider removes small disconnected opaque regions after assisted separation. Its value is a minimum region size per megapixel; set it to zero to disable cleanup. This can remove stray speckles, but may also remove intentionally detached details such as small logo marks, so use a low setting and inspect the preview. The original pixels remain available through **Undo assisted cutout**. The **Sample location influence** slider controls how strongly nearby marks are preferred: lower it when the same colours appear across the subject, or raise it when subject and background colours overlap but occupy different areas; use **Undo assisted cutout** to restore the prior pixels, or clear marks to start again. This is colour-sample-assisted separation, not semantic AI segmentation: overlapping subject/background colours can be confused, so inspect the result and add representative marks. **Remove flat background** remains available as an automatic four-corner alternative. Adjust the tolerance to control how much colour variation is removed, and use **Restore original layer** to undo the operation. This is a lightweight colour-based tool, not AI matting: it may remove matching colours in connected artwork or leave halos on shadows, gradients, hair, and detailed edges. Work on a duplicate layer when preserving the source matters. For precise results, use manual rectangular extraction. You can also sample a cover colour or clone a nearby clean background patch. The **Restore original poster** control resets the selected template's edits.

If OpenCV.js or Tesseract.js cannot load (for example, because a network or browser extension blocks the CDN), the corresponding scan or reconstruction feature will not work; reload with internet access or use the manual editing tools.

## GitHub Actions poster artifact

The repository includes a workflow named **Generate poster**. Open the Actions tab, select that workflow, and use **Run workflow** to provide a creative brief and poster copy. A successful run creates a downloadable PNG and JSON input record as an artifact. Artifacts are retained for 14 days.

The workflow validates the browser JavaScript and creates a branded graphic composition with Python and Pillow on a GitHub-hosted runner. It does not run a trained text-to-image model.

## Browser end-to-end validation

The **Browser editor end-to-end** workflow runs the poster editing journey and mocked image/video/music engine handoffs in headless Chromium. It also checks shared WebGPU ownership, disposal retry, device-readiness messaging, and cancellation while each engine is loading a model. These tests verify browser orchestration and UI recovery; mocked pipelines do not prove that real model weights load or generate output on a physical GPU.

After a run, open its **Artifacts** section and download `browser-e2e-diagnostics-<run-id>`. The artifact contains the JUnit test report and static-server log and is retained for seven days. See [DEVICE-VALIDATION.md](DEVICE-VALIDATION.md) for the separate physical-device test procedure.

## Deployment

The site is a static GitHub Pages app. The root contains `index.html`, the versioned stylesheet referenced by the page, `app.js`, and the supplied template images. No server-side backend is required.

## Guided GrabCut extraction

For more difficult backgrounds, select an image layer, mark several points on the subject with **Mark subject**, and several points on the background with **Mark background**. Choose **Run guided GrabCut** to run OpenCV's classical GrabCut segmentation locally in the browser. The tool starts with a full-image rectangle, applies the marks as definite foreground/background hints, and creates a transparent cutout. **Keep original and create cutout as a new layer** is enabled by default, so the source image and its geometry remain untouched; the source layer is temporarily hidden so the transparent cutout is visible over the poster, and you can re-enable the source from the layer visibility control. The cutout is aligned over it and can be moved or edited independently. Use **Undo assisted cutout** to remove that generated cutout layer and automatically show and reselect the original source layer. Turn the option off to replace the selected layer instead; in that mode, Undo restores the previous image. GrabCut is a traditional graph-based computer-vision method, not a neural segmentation model; it can still miss fine hair, transparent materials, low-contrast edges, or subjects touching the image border. The existing **Edge softness** slider also controls a light Gaussian alpha-mask smoothing pass for GrabCut results; set it to zero for a hard mask. The OpenCV.js library must load from its public CDN. See the [OpenCV.js GrabCut API](https://docs.opencv.org/3.4.13/dd/dfc/tutorial_js_grabcut.html) for its image, mask, model, rectangle, iteration and mode parameters.

## Freeform lasso extraction

Choose **Freeform lasso extraction**, then trace around a logo, product, person, icon, or illustration on the selected supplied or uploaded poster. The editor smooths the traced outline with quadratic curves and clips the original pixels into a transparent independent layer. The result can be moved, resized, rotated, flipped, trimmed, and exported. This is user-guided cropping, not automatic object recognition or semantic segmentation; trace close to the object boundary for the cleanest result. Press Escape to cancel.

The lasso supports outline correction: click **Undo last lasso point** or press Backspace/Delete while tracing to remove the most recent point. Keyboard undo is isolated from the image-layer delete shortcut, so correcting an outline will not delete the currently selected layer. The live preview uses the same smoothed quadratic-curve path as the exported cutout.

## Local edge-repair brushes

Select an image layer and use **Restore pixels brush** to paint pixels back from the layer's preserved pre-repair image, or **Erase pixels brush** to make painted areas transparent. Brush size is adjustable. Painting works in the selected layer's local coordinates, including its rotation and flips. **Undo edge repair** restores the original layer pixels captured before the first repair stroke. This is manual pixel repair, not automatic semantic edge detection; it is useful for tidying cutout edges and recovering details, but it does not infer missing content. Press **Stop brush** or Escape to leave brush mode; interrupted pointer gestures are safely ended.
