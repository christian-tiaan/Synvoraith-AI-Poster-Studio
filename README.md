# Synvoraith AI Poster Studio

A free browser-based poster composer with a charcoal-and-orange visual identity.

## Live editor

After GitHub Pages is enabled, the site is available at:

https://christian-tiaan.github.io/Synvoraith-AI-Poster-Studio/

## Browser poster generator

- Enter a topic or creative prompt and select **Generate poster**.
- The topic influences the headline, supporting copy, and visual motif.
- Topic-aware illustrations include technology, nature, events, education, health, and product-style motifs.
- Edit the headline, supporting copy, footer, visual concept, colours, and layout after generation.
- Export LinkedIn portrait, square, landscape, and story formats as PNG.
- No paid API, API key, local server, or account is required.

The browser generator is a prompt-aware graphic composition tool. It is **not** a trained text-to-image model and does not generate photorealistic images. The text remains editable and is rendered cleanly by the browser.

## GitHub Actions poster artifact

The repository includes a GitHub Actions workflow named **Generate poster**.

1. Open the repository's **Actions** tab.
2. Select **Generate poster**.
3. Choose **Run workflow** and enter a creative brief, format, headline, and supporting message.
4. Run it, then download the `synvoraith-generated-poster` artifact from the completed run.

The workflow validates the browser JavaScript, then uses Python and Pillow on a GitHub-hosted runner to create a branded graphic composition. The artifact includes a PNG and JSON record of the inputs and is retained for 14 days. It is not a trained text-to-image model.

## Publish with GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. Wait for the Pages deployment to complete.

The repository root contains `index.html`, `styles.css`, and `app.js`; no build step is needed. See [GitHub's publishing-source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Capability boundary

The included browser editor and GitHub Actions workflow are free graphic composition tools. A separate trained image-generation model would require a compatible hosted or locally running inference service; none is connected to this public Pages site at present.


## Supplied Synvoraith templates

The editor includes a template selector for the six supplied poster designs: Cybersecurity, Build Your Own LLM, Edge AI, two Image Processing layouts, and Offline Voice Translator. Template mode preserves the original poster artwork and embedded typography and exports at the source image's native dimensions. The original custom composition editor remains available under **Custom generated design**.

Note: text already baked into a supplied image is not independently editable. Use Custom generated design for fully editable text and layout. Template assets are stored under `assets/templates/`.
