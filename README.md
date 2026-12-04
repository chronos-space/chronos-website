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
- [`chronos-journey-blender/realism-v2/`](chronos-journey-blender/realism-v2/README.md): current detailed homepage characters, airport, coastal/lab/workshop assets, PBR maps, compressed exports, source projects, verification and credits. The previous assets remain in `chronos-journey-blender/human-story/`.
- [`chronos-journey-blender/`](chronos-journey-blender/): retained coastal world supporting the continuous homepage journey.
- [`productive-system-blender/`](productive-system-blender/README.md): production workcell used inside the journey, editable project, generator, GLB, verifier, and studio previews.
- [`chronos-core-blender/`](chronos-core-blender/README.md): retained previous homepage sculpture.

The website's publish directory is `chronos-website`, not the outer repository root. No hosting or automatic deployment is configured.

Generated reports, screenshots, caches, and local test dependencies are excluded by `.gitignore`. The working custom rover, editable source, required runtime dependencies, and vendor license are retained.

Contact submission, booking, availability, and missing-media areas are explicitly prototypes. See the website README for details.
