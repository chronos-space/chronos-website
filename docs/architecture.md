# Architecture

The site is static: Astro builds plain HTML, CSS and JavaScript into `dist/`,
and Cloudflare serves those files with no server code. Each page is real HTML
that reads without JavaScript; scripts add the interactions and the 3D.

## Pages

- `src/data/routes.js` lists every page once: its URL, its old `#` address,
  and which navigation item it belongs to. Program URLs come from each
  program's `slug` in `src/data/programs.js`. `OLD_HASHES` keeps the `#`
  links of the old five-program numbering working
  ([docs/content/program-route-migration.md](content/program-route-migration.md)). The navigation, the redirects
  from old `#` links and every test read this list.
- `src/pages/` has one file per page. `programs/[slug].astro` builds the
  pages of programs 02 and 04 from the data; `programs/pre-university.astro`
  is the rover story and `programs/product-development.astro` is Program 03
  with its two streams. `index.astro` opens with the journey
  (`src/components/journey/Journey.astro`) and `programs/index.astro` is the
  four-program exhibition. `404.astro` is the page for unknown addresses;
  `robots.txt.js` and `llms.txt.js` are generated from `src/data`.
- `src/layouts/BaseLayout.astro` is the frame of every page: `Head` (title,
  description, canonical URL, link previews, structured data, fonts),
  `Header`, `ScrollProgress`, `Footer` and `Toast`, plus the global styles.
- Page sections are components in `src/components/lab/`: `Masthead`,
  `SectionHead`, `LabLink`, `Media`, `Cta`, `Exhibit`, `ProgramRows`,
  `Pillars`, `ProjectPreview`, `Person`, and the interactive ones below.
  `LabPage` frames every page except the rover story.
- Facts live in `src/data/`: `programs.js` (with Product Development's
  streams and the project origins), `people.js`, `equipment.js`,
  `services.js`, `rover.js` (the rover's parts and labels) and `journey.js`
  (the homepage journey's chapters).

`lab-chrome` gives every page the same header and footer. `lab-site` adds the
shared content theme; the rover page doesn't get it.

## Scripts

Each interactive component has a `<script>` that imports and starts its
logic from `src/scripts/` (plain JavaScript). Astro bundles each script once
per page that uses the component, so a page only loads what it shows.

- `chrome.js`: the header's menu and language button, the scroll progress
  bar, the footer's year.
- `lab-page.js` (from `LabPage`): blocks marked `data-reveal` fade in as they
  come into view; media placeholders drift slightly with the scroll. Both
  stay still with reduced motion.
- `lab-controls.js`: the robot's pose buttons, the drive's explode button,
  the equipment filter, the access-request preview, the story chapter links
  and the clipboard-only contact form.
- `exhibits.js` (from `Exhibit`): each 3D exhibit loads three.js and starts
  when it comes within 400 px of the screen; `whenScene(kind)` gives other
  scripts the running scene. The rover story (`RoverStory`) starts at once.
- `journey.js` (from `Journey`): loads the homepage journey's scene after the
  page.
- `programs-explorer.js` (from the Programs page): the scroll-driven scenes,
  their numbered buttons and keys, and the four exhibits, loaded after the
  page.
- `toast.js`: short status messages.

## 3D

- `src/three/scenes.js`: the arm, hand, drive and electronics exhibits.
- The rover (Program 01): `src/components/rover/RoverStory.astro` is its
  markup, with `RoverChapter` and `RoverFacts`; its data is `src/data/rover.js`.
  `src/three/rover-experience.js` combines the full-width canvas and the
  narrative; `rover-story-math.js` maps scroll to five deterministic stages;
  `chronos-rover-model.js` loads the GLB, records the original transforms and
  animates the 19 assembly parents; `rover-camera.js` frames the parts;
  `rover-environment.js` lights them.

The model has 399 meshes and 151,882 triangles, with real tread geometry and
PBR materials. Brackets seat before motors; wheels align, rotate and seat
independently; electronics follow, and the wiring appears last. The final
transforms match the Blender export, and scrolling back reproduces the same
states. The unit tests check all of this.

`src/assets/models/chronos/chronos_rover.glb` is what the site loads (with a
hashed name): the Blender export in `rover-blender/`, compressed with meshopt
by `npm run model:optimize` (0.96 MB instead of 5.4 MB). The script keeps
every node's name, parent, extras and transform, and refuses to write the file
otherwise; the browser decodes it with three.js's meshopt decoder.

Rendering keeps natural scrolling, honours reduced motion, shows a readable
transcript if the model can't load, supports keyboard inspection, and disposes
of renderers when they're no longer needed.

### The homepage journey

Raghad's continuous story from consumption to production (PR #27), in one
renderer: `src/three/chronos-journey.js` maps native scroll to a reversible
camera path through five chapters, whose text is real HTML
(`src/data/journey.js`). `journey-human-story.js` adds the rigged graduate
and colleagues (37-bone skeletons, seven clips each), airport and work props;
`journey-production.js` binds the production cell, whose working cycle is
`production-pose.js`. The models are the `realism-v2` exports in
`src/assets/models/chronos/realism-v2/`, Draco-compressed; three.js's own
glTF Draco decoder decodes them in one or two workers (the CSP allows their
`blob:` workers). Rendering is capped at 30 fps, pauses off screen or in a
hidden tab, and shows a still final scene with reduced motion; the text
stays readable if WebGL or the models fail. The Blender sources,
verification reports and credits are in `chronos-journey-blender/`.

### The Programs exhibition

On a large screen with motion allowed, a sticky stage spans the four program
scenes and scroll moves them (`src/scripts/programs-explorer.js`); phones,
short screens, reduced motion and no JavaScript get ordinary sections. Each
scene has its own exhibit, rendering at 30 fps at most and only while on
screen:

- 01 `programs-rover.js`: the rover model, reusing the rover story's loader,
  camera fitting and lighting.
- 02 `programs-network.js`, with `programs-network-graph.js` (the
  disciplines and their relationships) and `programs-network-view.js`
  (camera fitting and labels): an illustrative map of fields of expertise.
- 03 `programs-glove.js`: the conceptual sign-language glove
  (`src/assets/models/chronos/chronos_sign_glove.glb`, from `glove-blender/`).
- 04 `programs-workspace.js`, with `programs-workspace-model.js` (procedural
  geometry) and `workspace-screen.js` (the display's canvas texture): a
  lead-screw assembly beside a display, with no imported assets.

The earlier homepage heroes (the Chronos Core and the productive-system
workcell) aren't on the site any more; their Blender projects stay in
`chronos-core-blender/` and `productive-system-blender/`.

## Delivery

- Fonts: Space Grotesk and DM Mono, self-hosted (`src/assets/fonts/`, OFL),
  loaded by `src/styles/fonts.css` and preloaded.
- Headers: `public/_headers`. After the build, `scripts/postbuild.mjs` puts the
  hashes of the site's inline scripts (only the old-link redirect on the home
  page) into the Content-Security-Policy. `blob:` is allowed for
  `connect-src` and `worker-src` only, for three.js (textures packed in a
  model, and the Draco decoder's workers). The only outside host allowed is
  Cloudflare Web Analytics, which Cloudflare adds to the live pages: its
  script (`static.cloudflareinsights.com`) and its reports
  (`cloudflareinsights.com`).

## Tests

See the README: unit tests (`tests/unit/`), browser tests and the axe
accessibility check (`tests/e2e/`), visual tests against the approved UI
(`tests/visual/`), link check and Lighthouse. `npm run check` runs them all
except the visual tests, which are deprecated for now and run only by hand
(`npm run test:visual`). CI runs the same as `npm run check`.
