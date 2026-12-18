# Synvoraith AI Poster Studio

A free, browser-based poster editor with a charcoal-and-orange visual identity.

## Live editor
After GitHub Pages is enabled, the site is available at:
https://christian-tiaan.github.io/Synvoraith-AI-Poster-Studio/

## Features
- Editable headline, supporting copy, footer, and visual concept
- LinkedIn portrait, square, landscape, and story formats
- Midnight, warm-white, and burnt-orange themes
- Editable accent colour, bold/minimal/split layouts
- PNG export directly in the browser
- No paid API, API key, or account required to design and export posters

## Publish with GitHub Pages
1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for the Pages deployment to finish.

The repository root contains `index.html`, `styles.css`, and `app.js`, so no build step is required.

## Image generation capability
The hosted editor creates poster compositions in the browser and exports PNGs. The optional **Generate background** button connects to a separately running local FastAPI service at `http://127.0.0.1:8000`. It is not a hosted GenAI endpoint and will report unavailable when that local service/model is not running. The standard editor and PNG export continue to work without it.

## Important distinction
This version is a poster design/composition tool, not a trained text-to-image foundation model. It does not claim to generate photorealistic images from prompts or train a model automatically.
