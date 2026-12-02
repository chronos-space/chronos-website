# Chronos website

The website of Chronos, an independent engineering laboratory in Lebanon: a
static site with real three.js exhibits and a scroll-controlled 3D rover.

The site is moving to Astro and Cloudflare in small steps, without changing
how it looks. See [`docs/REFACTOR-PLAN.md`](docs/REFACTOR-PLAN.md).

## Requirements

- Node.js, the version in [`.nvmrc`](.nvmrc) (`nvm use`), and npm.

## Quick start

```sh
nvm use
npm ci
npx playwright install chromium
npm run dev
```

Open http://localhost:4321/. The rover experience is
http://localhost:4321/programs/pre-university/. To check the production build instead:
`npm run build && npm run serve` (http://127.0.0.1:4173/).

## Commands

| Command               | What it does                                                             |
| --------------------- | ------------------------------------------------------------------------ |
| `npm run serve`       | Serve the site at http://127.0.0.1:4173/                                 |
| `npm run format`      | Format everything with Prettier                                          |
| `npm run lint`        | ESLint (JavaScript) and Stylelint (CSS)                                  |
| `npm run test:unit`   | Unit tests for the rover model and story (`node --test`)                 |
| `npm run test:links`  | Every local link and asset in the HTML exists                            |
| `npm run test:e2e`    | Browser tests: every page, menu, form, the rover and accessibility (axe) |
| `npm run test:visual` | Every page must look exactly like the approved UI (see below)            |
| `npm run lhci`        | Lighthouse: performance, accessibility, best practices, SEO              |
| `npm run check:fast`  | Format, lint, unit, links and browser tests: for quick loops             |
| `npm run check`       | Everything. **Run it before every push**; CI runs the same.              |

The first time, install Playwright's browser: `npx playwright install chromium`.

### Visual tests

`npm run test:visual` screenshots the approved UI (the git tag `ui-baseline`)
and this version the same way, in the same browser, and compares them: 13
pages at desktop and phone sizes, plus the rover at three points of its story.
Everything outside the 3D canvases must match exactly; each 3D canvas may
differ by under 1% of its pixels, because software WebGL leaves a few stray
pixels that change from run to run. Differences are in
`playwright-report/` (`npx playwright show-report`).

A pull request that changes the UI on purpose needs the owners' approval, and
then moves the tag: `git tag -f ui-baseline <commit> && git push -f origin ui-baseline`.

### Accessibility tests

`tests/e2e/a11y.spec.js` runs [axe](https://github.com/dequelabs/axe-core)
with the WCAG 2.2 A and AA rules on every page and the 404 page, at desktop
and phone sizes, and on the rover's inspection mode. Any serious or critical
issue fails it. It also checks the "Skip to content" link. Run it alone with
`npx playwright test --project=e2e tests/e2e/a11y.spec.js`.

Issues that can only be fixed by changing how the site looks (for now, some
small red text that is below the 4.5:1 contrast ratio) are listed in its
`KNOWN` list, with the elements and the reason, until the owners decide.

## Structure

```
src/pages/         one page per route ([...page].astro) and the 404 page
src/layouts/       the shared shell: head, header, footer
src/components/    the page templates (lab/) and the rover page (rover/)
src/scripts/       the browser code: menu, interactions, loading the 3D
src/three/         the 3D exhibits and the rover (three.js)
src/data/          the facts (site-content.js) and every page's URL (routes.js)
src/styles/        the four stylesheets, in this order
src/assets/        the logo and the rover model (hashed file names when built)
public/            files served as they are (favicon)
tests/             unit/, e2e/ (Playwright), visual/, and site.js (the list of pages)
scripts/           the static server, link check, visual-test and Lighthouse runners
rover-blender/     the editable Blender rover, its generator and the raw GLB export
docs/              the refactor plan and architecture decisions (docs/adr/)
```

More detail: [`docs/architecture.md`](docs/architecture.md). The official
Program 1 content is in [`docs/content/program-01.md`](docs/content/program-01.md).

## Performance

- Pages without 3D load 3 KB of JavaScript (gzip). The five pages with 3D load
  three.js only when an exhibit comes near the screen (about 174 KB gzip).
- One stylesheet (18 KB gzip). Fonts are self-hosted and preloaded: no
  requests to Google or any other host.
- The rover model is meshopt-compressed: 0.96 MB instead of 5.4 MB, with the
  same nodes, names and transforms (`npm run model:optimize`).
- `public/_headers`: hashed files are cached for a year; every response gets
  a strict Content-Security-Policy and other security headers. The test
  server applies the same file, so browser tests catch policy violations.
- `npm run test:budgets` and Lighthouse (`npm run lhci`) fail the check when
  a page goes over budget.

## Search and sharing

Each page gets its title and description from its own visible copy
(`src/data/seo.js`), a canonical URL, Open Graph and Twitter tags with a
1200×630 preview image (`public/og/chronos.jpg`, made from the real home page
by `node scripts/make-og-image.mjs`), and structured data (JSON-LD) built only
from facts the site shows. Astro writes `sitemap-index.xml`; `robots.txt`
points to it. Builds use `SITE_URL` for absolute URLs; deploys must set it.

For AI search (GEO): every page reads without JavaScript, and `llms.txt`
summarises the site from the same data. The policy for AI crawlers is one
setting, `AI_CRAWLER_POLICY` in `src/data/robots.js` (allow all, search only,
or block all); it allows all until the owners decide.

## Deploys

- **Previews:** each pull request gets its own Cloudflare preview, linked in a
  comment (`.github/workflows/preview.yml`). Search engines are told to skip
  previews. Open the preview, on a phone too, before approving.
- **Production:** `.github/workflows/deploy.yml` deploys `main` to Cloudflare,
  only after `main-guard` has confirmed the push was an approved pull request.
- Both are off until an admin sets up Cloudflare: see
  [`docs/GO-LIVE.md`](docs/GO-LIVE.md).

## How we work

- Work on a branch and open a pull request. `main` only changes through
  approved pull requests; the org's guardrails undo anything else.
- Fill in the pull request template. An admin of this repo approves.
- AI agents follow [`AGENTS.md`](AGENTS.md).
- The org's guide: https://github.com/chronos-space/.github/blob/main/CONTRIBUTING.md

## Content and its limits

The site has Home, Programs and their details, Projects, The Space, Services,
Our Story (with the team) and Contact. The official program facts, phased
rollout and team profiles are kept as supplied. The rover is a visual example
across disciplines: not a promise that students build this exact machine, and
not a demonstration of autonomous AI.

Still pending from Chronos: project documentation, approved photos and video,
team portraits and LinkedIn links, the confirmed equipment inventory, opening
hours and public contact details. Reservations and availability are
non-working previews; the contact form only copies an inquiry and sends
nothing. The Arabic version and real booking or messaging are future work.

## Third-party code

three.js 0.187.0 (MIT) comes from npm and is bundled by Astro.
