# Architecture

The site is buildless HTML/CSS and native ES modules. `main.js` owns hash routing, scroll reset, navigation, scene attachment, and teardown. Reloading a hash route requires only a static HTTP server.

## Shared site

- `site-content.js`: official English program and founding-team content.
- `site-pages.js`: page templates and reusable editorial components.
- `site-interactions.js`: reveals, filters, chapter links, prototype request previews, and clipboard-only inquiries.
- `laboratory.css`: shared `--lab-*` tokens, header/footer theme, and redesigned page styles.
- `styles.css` / `design.css`: base styles also used by the rover and existing exhibits.
- `scenes.js`: original arm, hand, drive, and electronics exhibits.

`lab-chrome` applies consistent navigation/footer styling on every route. The rover does not receive `lab-page` or the other pages' content theme.

## Rover

`rover-experience.js` combines the full-width canvas and HTML narrative. `rover-story-math.js` maps scroll to five deterministic stages. `chronos-rover-model.js` loads the custom GLB, records original transforms, and animates 19 authored assembly parents. `rover-camera.js` fits projected component geometry; `rover-environment.js` supplies lighting.

The model has 399 meshes and 151,882 triangles. It retains real tread geometry and imported PBR materials. Brackets seat before motors; wheels align, rotate, and seat independently. Electronics follow, and routed wiring reveals in place last. The final transforms match the original GLB. Reverse scrolling reproduces the same states.

`robot-assembly.js` exports the shared renderer setup used by the current rover. It still imports `ground-robot.js`; both files are runtime dependencies and are intentionally retained. The old NASA loader, model, ZIP, and unused dashboard stylesheet have been removed.

Rendering and interaction preserve natural scrolling, reduced motion, loading failure content, keyboard inspection, and route teardown. The website uses the GLB under `assets/models/chronos/`; the original export and editable source are under `../rover-blender/`.

## Assets and content

The original Chronos logo, favicon, Three.js modules, GLTFLoader support module, and vendor license are required. Images/video/inventory/project documentation that have not been supplied remain clearly marked. No live booking, availability, messaging backend, or unverified contact details are represented as operational.

The official Program 1 content excerpt is retained in [program-01-content.md](program-01-content.md).

## Validation artifacts

Node tests live in `tests/`. Browser tools use temporary Playwright dependencies in the outer `.qa/` directory. Browser screenshots and reports are written under `.qa/results/`, outside the public website and ignored by Git. They are generated during validation rather than committed.
