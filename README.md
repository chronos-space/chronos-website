# Chronos

A static engineering-laboratory website with real Three.js exhibits and a scroll-controlled custom educational rover.

## Run locally

From this repository's root:

```sh
python -m http.server 8000 --directory chronos-website
```

Open **http://localhost:8000/**. The rover experience is **http://localhost:8000/#programs/01**.

No website dependency installation or build step is required. Three.js is bundled locally; Google Fonts has system-font fallbacks.

## Repository structure

- [`chronos-website/`](chronos-website/README.md): the deployable website, required assets, documentation, and tests.
- [`rover-blender/`](rover-blender/README.md): editable Blender project, generator, original GLB export, and structural verifier.

The website's publish directory is `chronos-website`, not the outer repository root. No hosting or automatic deployment is configured.

Generated reports, screenshots, caches, and local test dependencies are excluded by `.gitignore`. The working custom rover, editable source, required runtime dependencies, and vendor license are retained.

Contact submission, booking, availability, and missing-media areas are explicitly prototypes. See the website README for details.
