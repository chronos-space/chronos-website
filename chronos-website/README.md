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
- `chronos-journey.js` / `journey.css` / `journey-content.js`: current homepage, five native-scroll chapters in one persistent Three.js scene.
- `journey-human-story.js`: rigged recurring graduate and supporting actors, airport/work props, progressive asset loading, deterministic scroll poses and repeated output.
- `journey-production.js` / `productive-system.js`: existing manufacturing mechanism bound into the journey; no second renderer or animation loop. `home-production.css` retains the prior isolated workcell layout.
- `chronos-core.js` / `home-core.css`: shared hero lifecycle/layout and retained previous sculpture implementation.
- `site-content.js` / `site-pages.js` / `site-interactions.js`: factual copy, page templates, and shared interactions.
- `programs-page.js` / `programs-page.css`: Programs-only full-viewport scroll exhibition, direct numbered navigation, and mobile/reduced-motion vertical layouts.
- `programs-glove.js`: Program 03 conceptual glove, original GLB skin/animation, cached loading, geometry-fitted camera, and visibility-aware rendering.
- `programs-workspace.js` / `programs-workspace-model.js` / `workspace-screen.js`: Program 04 procedural display and lead-screw assembly, executable sample software interface, camera fitting, and rendering lifecycle.
- `product-development.js`: Product Development detail, student-initiated and Chronos-initiated streams, and project-origin categories.
- `laboratory.css`: shared dark design tokens and components. `lab-chrome` gives every route the same header/footer; rover content keeps its own styles.
- `rover-experience.js` / `.css`, `rover-story-math.js`, `rover-camera.js`, `rover-environment.js`, `chronos-rover-model.js`: the five-stage rover narrative and inspection.
- `scenes.js`: existing arm, hand, drive, and electronics exhibits.
- `robot-assembly.js` / `ground-robot.js`: imported renderer/module dependencies retained by the rover.
- `assets/`: logo, favicon, approved rover and glove GLBs, bundled Three.js modules, and their license.
- `tests/`: current asset, narrative, and browser checks.
- `docs/`: concise architecture and official Program 1 content.

See [architecture.md](docs/architecture.md) for implementation details and [the Blender source directory](../rover-blender/README.md) for the editable model.

The homepage's [editable characters and environments](../chronos-journey-blender/realism-v2/README.md) include Blender sources, seven skeletal clips, previews, and MakeHuman CC0 facial-topology credits. Its coastal world is retained in `chronos-journey-blender/`. The production workcell is in [productive-system-blender](../productive-system-blender/README.md), with generator, export, verifier and studio previews. The previous [Chronos Core](../chronos-core-blender/README.md) and the original arm in `scenes.js` are retained for reversibility.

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
node chronos-website/tests/programs-page.cjs
node chronos-website/tests/programs-glove.cjs
node chronos-website/tests/programs-workspace.cjs
node chronos-website/tests/chronos-journey.cjs
node chronos-website/tests/chronos-realism.cjs
```

For the dedicated rover browser regression, set `SITE_TEST_URL` to `http://localhost:8001/`, or serve the site on its default test port 8000, then run `node chronos-website/tests/chronos-browser.cjs`.

Generated browser reports/screenshots live in `.qa/results/`; reference fixtures and temporary dependencies also live in `.qa/`. This directory is ignored by Git.

## Content and operational limits

The site includes Home, Programs and details, Projects, The Space, Services, Our Story/People, and Contact. Official program facts, phased rollout, and team profiles are preserved. The rover is a visual interdisciplinary example, not a promise that students build this exact machine or a demonstration of autonomous AI operation.

Project documentation, approved photographs/video, team portraits/LinkedIn links, confirmed equipment inventory/specifications, opening hours, and public contact details remain pending. Reservations and availability are non-operational prototypes. The contact form only copies an inquiry and does not send a message. Arabic translation and real booking/messaging integrations remain future work.

## Third-party code

Three.js 0.170.0 and its loader support modules are vendored under `assets/vendor/three/`. Keep the bundled `LICENSE` with those files.

The current website presents four programs. Program 03 combines University Project Incubation and Development of New Productive Enterprises; Program 04 is Consulting and Engineering Services. Historical source documents are unchanged. See [route migration](docs/program-route-migration.md) for old Program 04/05 links.

The homepage character faces adapt the MakeHuman CC0 base mesh. [Asset sources and license](../chronos-journey-blender/human-story/third-party/SOURCES.md) accompany the editable sources. Clothing, rigging, props, environments and animations are authored for Chronos.

The cinematic journey now loads its five detailed, PBR-textured GLBs from `assets/models/chronos/realism-v2/`, using the locally bundled Three.js Draco decoder. Previous assets remain recoverable. [Revision details, rebuild commands, performance and limits](../chronos-journey-blender/realism-v2/README.md) and [asset/code licenses](../chronos-journey-blender/realism-v2/SOURCES.md) accompany the source projects. No post-processing composer was added.
