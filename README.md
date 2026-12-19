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


## Editing supplied templates

The editor includes six supplied poster designs: Cybersecurity, Build Your Own LLM, Edge AI, two Image Processing layouts, and Offline Voice Translator. The image files are stored in the repository root and loaded directly by the live editor.

To replace existing wording on a supplied template:

1. Choose a supplied template.
2. Click **Select text area on poster** and drag around the wording to replace.
3. Enter a replacement headline and supporting message.
4. Adjust text size, alignment, horizontal/vertical position, and text colour.
5. For a closer background match, use **Clone clean background texture**: first select a nearby clean patch, then select the wording area. Adjust edge feathering if needed.
6. Export the result as PNG.

You can save multiple replacement areas on one template and edit them independently. The original artwork outside the selected areas is retained.

**Editing limitation:** typography is baked into the original template image. The editor covers the selected wording with a sampled colour or cloned rectangular background patch, then draws new editable text over it. It is not AI inpainting; complex patterns, gradients, shadows, and overlapping artwork may not be reconstructed perfectly. Use **Custom generated design** when you need a fully editable poster layout from scratch.
