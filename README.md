# Synvoraith AI Poster Studio

A free browser-based poster editor with a charcoal-and-orange visual identity.

## Live editor

After GitHub Pages is enabled, the site is available at:
https://christian-tiaan.github.io/Synvoraith-AI-Poster-Studio/

## Browser editor features

- Editable headline, supporting copy, footer, and visual concept
- LinkedIn portrait, square, landscape, and story formats
- Midnight, warm-white, and burnt-orange themes
- Editable accent colour, bold/minimal/split layouts
- PNG export directly in the browser
- No paid API, API key, or account required to design and export posters

## Free prompt-assisted poster output

The repository includes a GitHub Actions workflow named **Generate poster**.

1. Open the repository's **Actions** tab.
2. Select **Generate poster**.
3. Choose **Run workflow** and enter a creative brief, format, headline, and supporting message.
4. Run it, then download the `synvoraith-generated-poster` artifact from the completed run.

The workflow uses Python and Pillow on GitHub-hosted runners. It creates a deterministic, branded graphic composition from the prompt and text. It is **not** a trained text-to-image model and does not produce photorealistic AI imagery. The artifact includes a PNG and JSON record of the inputs. Artifacts are retained for 14 days.

## Publish with GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. Wait for the Pages deployment to complete.

The repository root contains `index.html`, `styles.css`, and `app.js`; no build step is needed. GitHub Pages is free for public repositories. See [GitHub's publishing-source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Optional local image-generation API

The browser editor's optional **Generate background** button calls a separately running local FastAPI service at `http://127.0.0.1:8000`. It is not a hosted endpoint. It requires the local service and a compatible configured model; it will report unavailable otherwise. The editor and PNG export work without it.

## Capability boundary

The browser editor and GitHub Actions workflow are free composition tools. Neither claims to be a trained generative image model. No paid API, paid plan, or API key is required for the included features.
