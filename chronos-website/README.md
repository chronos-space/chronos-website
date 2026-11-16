# Chronos website

A buildless, responsive engineering-laboratory website with real Three.js exhibits and a scroll-controlled educational rover. Content uses the official English Chronos program and founding-team information supplied for this project.

## Run

From the outer repository root:

```sh
python -m http.server 8000 --directory chronos-website
```

Open **http://localhost:8000/**. The Pre-University / High School experience is **http://localhost:8000/#programs/01**. Use HTTP rather than opening `index.html` directly.

No runtime npm dependencies or build step are required. Three.js is bundled locally; only Google Fonts needs an external request, with system-font fallbacks.

## Structure

- `index.html`: shared shell, logo, navigation, footer, and stylesheet/module entry points.
- `main.js`: hash routing, navigation state, scroll reset, and scene lifecycle.
- `site-content.js` / `site-pages.js` / `site-interactions.js`: factual copy, page templates, and shared interactions.
- `laboratory.css`: shared dark design tokens and components. `lab-chrome` gives every route the same header/footer; rover content keeps its own styles.
- `rover-experience.js` / `.css`, `rover-story-math.js`, `rover-camera.js`, `rover-environment.js`, `chronos-rover-model.js`: the five-stage rover narrative and inspection.
- `scenes.js`: existing arm, hand, drive, and electronics exhibits.
- `robot-assembly.js` / `ground-robot.js`: imported renderer/module dependencies retained by the rover.
- `assets/`: logo, favicon, active custom GLB, bundled Three.js modules, and their license.
- `tests/`: current asset, narrative, and browser checks.
- `docs/`: concise architecture and official Program 1 content.

See [architecture.md](docs/architecture.md) for implementation details and [the Blender source directory](../rover-blender/README.md) for the editable model.

## Validation

From the outer repository root, with Node.js installed:

```sh
node --test chronos-website/tests/chronos-rover.test.mjs chronos-website/tests/rover-story.test.mjs chronos-website/tests/ground-robot.test.mjs
```

Optional browser checks require Google Chrome, Playwright, and Python with Pillow for reference-image comparisons. These are development tools, not website dependencies.

Start the test server:

```sh
python -m http.server 8001 --directory chronos-website
```

In another terminal at the outer repository root:

```sh
npm install --prefix .qa --no-audit --no-fund playwright
node chronos-website/tests/site-rover-reference.cjs
node chronos-website/tests/site-browser.cjs
node chronos-website/tests/site-touch.cjs
node chronos-website/tests/shared-chrome.cjs
```

For the dedicated rover browser regression, set `SITE_TEST_URL` to `http://localhost:8001/`, or serve the site on its default test port 8000, then run `node chronos-website/tests/chronos-browser.cjs`.

Generated browser reports/screenshots live in `.qa/results/`; reference fixtures and temporary dependencies also live in `.qa/`. This directory is ignored by Git.

## Content and operational limits

The site includes Home, Programs and details, Projects, The Space, Services, Our Story/People, and Contact. Official program facts, phased rollout, and team profiles are preserved. The rover is a visual interdisciplinary example, not a promise that students build this exact machine or a demonstration of autonomous AI operation.

Project documentation, approved photographs/video, team portraits/LinkedIn links, confirmed equipment inventory/specifications, opening hours, and public contact details remain pending. Reservations and availability are non-operational prototypes. The contact form only copies an inquiry and does not send a message. Arabic translation and real booking/messaging integrations remain future work.

## Third-party code

Three.js 0.170.0 and its loader support modules are vendored under `assets/vendor/three/`. Keep the bundled `LICENSE` with those files.
