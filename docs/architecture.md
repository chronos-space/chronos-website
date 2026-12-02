# Architecture

The site is static: Astro builds plain HTML, CSS and JavaScript into `dist/`,
and Cloudflare serves those files with no server code. Each page is real HTML
that reads without JavaScript; scripts add the interactions and the 3D.

## Pages

- `src/data/routes.js` lists every page once: its URL, its old `#` address,
  and which navigation item it belongs to. The navigation, the redirects from
  old `#` links and every test read this list.
- `src/pages/[...page].astro` builds one page per route from the templates in
  `src/components/lab/templates.js` (HTML strings, rendered at build time).
  `src/pages/404.astro` is the page for unknown addresses.
- `src/layouts/BaseLayout.astro` is the shell around every page: head, header,
  navigation, footer, and the script. It keeps the original markup and
  whitespace exactly, so Prettier skips it.
- `src/data/site-content.js` holds the official English program and
  founding-team content. Pages, structured data and `llms.txt` come from it.

`lab-chrome` gives every page the same header and footer. `lab-site` adds the
shared content theme; the rover page doesn't get it.

## Scripts

`src/scripts/site-shell.js` runs on every page: the menu, the toast, the
scroll progress bar, and the page's interactions (`interactions.js`: reveals,
filters, chapter links, the access-request preview, the clipboard-only contact
form). It loads three.js only on pages with an exhibit or the rover, with
dynamic `import()`, so the other pages never download it. Each exhibit starts
when it comes within 400 px of the screen; the rover starts at once.

## 3D

- `src/three/scenes.js`: the arm, hand, drive and electronics exhibits.
- The rover (Program 01): `src/components/rover/rover-page.js` is its markup.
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

## Delivery

- Fonts: Space Grotesk and DM Mono, self-hosted (`src/assets/fonts/`, OFL),
  loaded by `src/styles/fonts.css` and preloaded.
- Headers: `public/_headers`. After the build, `scripts/postbuild.mjs` puts the
  hashes of the site's inline scripts (only the old-link redirect on the home
  page) into the Content-Security-Policy.

## Tests

See the README: unit tests (`tests/unit/`), browser tests and the axe
accessibility check (`tests/e2e/`), visual tests against the approved UI
(`tests/visual/`), link check and Lighthouse. `npm run check` runs them all,
and CI runs the same.
