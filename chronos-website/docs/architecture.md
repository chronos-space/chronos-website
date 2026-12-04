# Architecture

The site is buildless HTML/CSS and native ES modules. `main.js` owns hash routing, scroll reset, navigation, scene attachment, and teardown. Reloading a hash route requires only a static HTTP server.

## Shared site

- `site-content.js`: official English program and founding-team content.
- `site-pages.js`: page templates and reusable editorial components.
- `programs-page.js` / `programs-page.css`: a native-scroll Programs exhibition. On desktop a sticky stage spans 3.55 available viewport heights for the four-program sequence (1 + 3 x 0.85); requestAnimationFrame maps scroll distance to synchronized translation, scale, parallax, and opacity. Numbered shortcuts and arrow/Home/End keys scroll to exact scene positions. Returning from a detail route restores the selected scene; reload starts at the first. Mobile, short screens, reduced motion, and no-JS use readable vertical sections. All listeners and pending frames are disposed on route changes. The dedicated rover and other page layouts remain separate.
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

Each program exhibit belongs inside its `.pe-visual[data-program-media]` container; renderer lifetime is managed alongside `initProgramsExplorer`. All four overview visuals now use real Three.js canvases.

Program 01 now mounts `programs-rover.js` in its existing media slot. It reuses `loadChronosRover`, the shared studio renderer/environment, and geometry-based camera fitting against the existing public GLB. Each mounted exhibit owns its parsed model and GPU resources; browser HTTP caching reuses the asset response without sharing disposable materials with the detail page. Rendering is capped at 30 fps with capped pixel density and a static shadow map, pauses outside the visible first scene or hidden tabs, and uses still rendering for reduced motion. Abort, observers, events, animation frames, model, lighting, environment and renderer are cleaned up on unmount.

Program 02 uses `programs-network.js` for lifecycle and animation, `programs-network-graph.js` for authored disciplines, shared instrument geometry and curved relationships, and `programs-network-view.js` for camera fitting and projected callouts. Ten disciplines occupy asymmetric foreground, middle and background layers; four supporting nodes extend the computing, engineering/design and application clusters. Four foreground instruments combine metallic cores, collars, partial orbital rings and index marks. Twenty-one data-driven curves include a restrained, single-signal Knowledge -> Specialization -> Application progression. Six desktop callouts use short leaders and bounded collision resolution; portrait recomposition uses four labels and different authored node positions. The constellation uses roughly 11,850 triangles and 88 draw calls, no textures, shadows or post-processing, and retains the existing lazy initialization, 30 fps cap, capped pixel density, visibility gating, static reduced-motion presentation and GPU/listener teardown. Program 01's renderer, approved model, framing and materials remain separate and unchanged.

Final Program 02 polish increases discipline instruments by 18% and supporting markers by 12%, preserving every graph position and relationship. Shared depth-tier PBR materials, slightly brighter key/fill lighting and connections, a 36-degree perspective, and gently damped pointer parallax improve legibility and depth without changing the media dimensions. Labels use 11px desktop / 10px mobile technical type, translucent underlays, geometry-aware leader spacing and collision checks against both labels and nodes. Cybersecurity and Robotics alternate within the existing knowledge/application emphasis cycle, retaining six desktop labels and four on mobile. Geometry and draw counts are unchanged.

Program 03 mounts `programs-glove.js` inside its existing media slot. The public `assets/models/chronos/chronos_sign_glove.glb` is byte-identical to the reviewed export in `../glove-blender/`; the Blender project/generator are not runtime dependencies and were not changed for integration. Immutable GLB bytes are fetched once per module lifetime independently of scrolling; each mount parses its own skeleton/materials, avoiding shared disposable GPU state. The existing studio-renderer helper provides a transparent canvas, light-card reflections and adjusted key/fill/rim lights without recoloring the original materials. No floor, grid, controls, post-processing or shadows are added.

The glove camera envelope is prepared once from actual CPU-skinned vertices at open, intermediate and partial-closure poses, reduced to 78 directional support points. The camera fits and centers this stable envelope for each viewport, leaving space for the concept caption. The original `PartialClosure` first half-clip is sampled forward and backward over an 11-second cycle; reduced motion shows the open hand. Existing carousel distance controls visibility/exit and a restrained camera offset; no extra pinning or scroll handling is introduced. Active rendering is capped at 30 fps with 1.5 desktop / 1.25 compact pixel density. Offscreen/hidden-tab animation pauses, resizing is observed, and teardown removes events, observers, mixer state, textures, geometry, studio environment and renderer. Raw-byte caching persists without retaining an active model or renderer.

Current website organization: 01 Pre-University, 02 Applied Skills Training, 03 Product Development, 04 Consulting and Engineering Services. `site-content.js` holds the four programs plus the two Product Development streams. `product-development.js` builds the editorial Product Development detail page and verified-origin project categories. The original supplied content documents remain historical sources. See [program-route-migration.md](program-route-migration.md) for numeric-link compatibility. The slider derives its last stage, progress, keyboard limit and travel from the program count; its three existing 3D exhibit modules and assets are unchanged.

Desktop program compositions use a `minmax(0, 1fr)` content row and constrain media to its available height. Short-screen spacing below 700px keeps the expanded Product Development copy and every Explore Program action clear of the numbered navigation, without changing the exhibit modules or normal-size typography.


Program 04 uses `programs-workspace.js` for lazy rendering, `programs-workspace-model.js` for shared procedural geometry, and `workspace-screen.js` for a single 1440 x 900 canvas texture. The physical display shows an executable sample order-summary function and its business-application output, independently of the mechanism. A twin-rail carriage travels +/-35 mm while a modeled 4 mm-lead screw, coupler, and motor shaft rotate in the corresponding pitch relationship. Bored supports, bearings, fasteners, mounting holes, bevels, and PBR metals are actual geometry. No imported assets are used.

The workspace reuses the studio renderer/environment helper, with adjusted key/fill/rim lights, no shadows or post-processing, under 47,000 triangles and 119 draw calls. One visibility-gated loop caps rendering at 30 fps; pixel density is capped at 1.5 desktop / 1.25 mobile. The interface texture updates only on caret-state changes. Camera fitting covers both extremes of the carriage stroke; mobile recomposes the two objects. Reduced motion uses a centered static carriage. Route teardown disposes owned geometry, materials, texture, environment, lighting and renderer, and removes observers/listeners. This is an illustrative visual prototype, not production CAD or a connected business application.


## Previous homepage Chronos Core (retained)

`chronos-core.js` replaces only the homepage arm mount; the original robot implementation is retained in `scenes.js`. `home-core.css` scopes all new composition rules to the hero. Other homepage sections, program exhibits, routes and shared chrome remain unchanged. The model is authored in `../chronos-core-blender/` and loaded from the public GLB by GLTFLoader; no sculpture geometry is rebuilt in JavaScript. The export retains Stationary_Frame -> Outer_Gimbal_X -> Inner_Gimbal_Z -> Productive_Cassette_Y and shares repeated geometry (184 mesh instances, 42 mesh definitions, 89,844 triangles, approximately 1.48 MB, no textures).

The mounted Core owns its decoded resources and a single 30 fps-capped loop, using the existing studio-renderer/environment helper with adjusted neutral key, blue fill and rim lights. Shadows and post-processing are disabled. A cached swept silhouette fits the camera without frame-by-frame geometry scans or zoom pumping. DPR is capped at 1.5 desktop and 1.25 mobile. Async model loading leaves the headline and CTAs immediately usable; failed loading or unavailable WebGL leaves a readable conceptual description and working navigation.

The 3.5-second entrance uses staggered offsets along the exported assembly axes, then bounded gimbal oscillation and slow cassette rotation. Native page scroll adds a small camera approach and gimbal offset, with no scroll pinning or added narrative length. Upward scrolling restores the same settled pose for the same time and progress. Touch is never captured; desktop pointer movement adds only camera parallax. Reduced motion uses the complete authored pose and no continuous loop. Offscreen or hidden-tab rendering stops; return resumes without a time jump. Unmount aborts pending fetches, releases late parses, cancels RAF, disconnects observers/listeners and disposes owned geometry, materials, lighting, environment and renderer.


## Current homepage productive system

`productive-system.js` mounts the Blender-authored `chronos_productive_system.glb` in the homepage media slot, replacing the Core mount without changing other homepage sections. It subclasses the retained Core renderer/lifecycle shell and overrides model loading, pose, envelope fitting, camera and fallback text. The Core asset is not fetched. `home-production.css` scopes additional framing to this hero; headline and supporting copy retain their meaning. Core source/assets remain available for rollback.

The editable source in `../productive-system-blender/` retains 284 individually selectable meshes. After saving that project, the exporter explicitly batches static surfaces by material within each moving assembly, avoiding a Blender 5.2 generic-attribute join issue. The public GLB has 135 main-pass mesh draws, 61,936 triangles and is about 2.67 MB, without textures. It preserves stage groups, two guided rams, 29 rollers, the carrier, four fold hinges, cover fork/shuttle and side-transfer pusher. Review cameras/lights/ground are excluded.

Seven staged groups assemble over 3.6 seconds, using small installation offsets and short material fades. A single illustrative pass then moves a cut blank into its forming pocket, lowers the guided punch, folds four walls, transfers the tray, feeds a supported service cover, retracts its fork, seats the cover and moves the finished module onto the output bench. The first output arrives around 10.5 seconds and is staged by 11.6 seconds. Restrained stock-feed, roller and unloaded-tool motions continue after arrival; no continuous throughput or factory operation is claimed. Production state is time-based; native scrolling only changes the fitted camera, so reverse scroll does not reset material or tools.

A stable swept-geometry envelope frames the entire sequence with a perspective camera and slight pointer parallax. Soft key/fill/rim lights and a single 1024 desktop / 512 mobile shadow map reveal the relationships between parts and floor. There is no bloom, fog, post-processing, viewer panel or scroll pinning. Rendering is capped at 30 fps and DPR at 1.5 desktop / 1.25 mobile; hidden/offscreen rendering pauses. Reduced motion shows the finished static workcell. The existing async load, readable fallback, fetch abort, late-parse disposal, and per-mount GPU/listener cleanup are retained.

`tests/productive-system.cjs` covers phase geometry/framing across seven viewport/motion configurations, guided tool contact, fold state, output placement, reverse scroll, offscreen pause, native touch scroll, fallback, refresh and teardown. The full-site regression and four Programs exhibits are also checked after integration.


## Current homepage: human-centered continuous journey

`chronos-journey.js` retains the single renderer, native scroll mapping, reversible camera curve and visibility-aware lifecycle. `journey-human-story.js` adds scene content only: a recurring rigged graduate, supporting colleagues, airport and technical work props. `journey-content.js` supplies five accessible HTML chapters: departure, consumption, commitment, production and society. Earlier isolated Core/workcell implementations remain recoverable.

The two character GLBs have 37-bone skeletons, seven authored action clips and 19 material/prop-batched skinned meshes each. Independent cloned skeletons/mixers share geometry. Airport and graduate load with the coastal world; supporting colleagues and the production cell load near their chapter. Animation mixers are evaluated by the existing draw function. Native scrolling is never intercepted. Walking and travel are deterministic in scroll progress; work gestures use the existing elapsed clock. Mobile reframes the scene and hides one secondary maintenance actor. Reduced motion uses a static final scene and readable vertical chapters; asset/WebGL failure exposes all chapter copy.

`journey-production.js` binds the retained production cell's pose methods without constructing another renderer or RAF. The completed product is reused on a rack in three repeated outputs. Team workstations settle before the graduate arrives. The original tiny architectural figures are suppressed in all chapters; the original world asset/source remain intact.

Skip story accounts for the actual global header and the global scroll padding. An intersection observer on the media holder, with a header-aware top margin, pauses rendering after the sticky scene leaves the visible area. Route teardown aborts fetches, stops/uncaches mixers, disconnects observers and releases owned geometry, materials and the renderer. Source character meshes, rigs, actions, GLBs, verifier and license documentation are in `chronos-journey-blender/human-story/`. Faces adapt the MakeHuman CC0 asset; no third-party application code or animations are used.

The supporting economic world is conceptual and compressed, not a geographic map. The graduate's alternate trajectory and future workshops communicate aspirations, not established outcomes or a claim that everyone returns. The asset README records stylization and animation limitations.


## Homepage asset refinement: realism-v2

The current journey loads the separate `assets/models/chronos/realism-v2/` exports. The previous GLBs and editable sources remain intact. Refined characters retain 37 bones/seven clips, with 21 prop/material-batched skinned meshes each. Scenes gain UV-mapped small original PBR surface maps and architectural, lab and machinery details. Editable sources and the verification/contact reports are in `chronos-journey-blender/realism-v2/`.

A homepage-owned DRACOLoader shares its decoder pool across the journey's GLTF parses. It uses the matching local r170 decoder and a one/two-worker limit. Pending decoding completes before worker teardown. Other pages retain their existing loaders and models. Geometry compression reduces the full five-GLB payload despite increased geometry and texture detail.

Actor mixers now evaluate explicit clip times and progress-dependent blend weights, making skeletal crossfades reversible without a tween clock. Root travel matches the authored stance/swing gait. Source verification checks foot contacts, typing height and rear machinery clearance. Scene rendering adds anisotropic texture filtering, a controlled rim and practical light, window-oriented departure key light and header-independent chapter shadow framing. The one-renderer journey and native scrolling remain unchanged. There is no new post-processing pipeline. Resource teardown also closes owned texture bitmaps.
