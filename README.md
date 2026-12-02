# Chronos website

The website of Chronos, an independent engineering laboratory in Lebanon: a
static site with real three.js exhibits and a scroll-controlled 3D rover.

The site is moving to Astro and Cloudflare in small steps, without changing
how it looks. See [`docs/REFACTOR-PLAN.md`](docs/REFACTOR-PLAN.md).

## Requirements

- Node.js, the version in [`.nvmrc`](.nvmrc) (`nvm use`), and npm.
- Python 3 or any static file server, to run the site locally.

## Quick start

```sh
npm ci
python3 -m http.server 8000 --directory chronos-website
```

Open http://localhost:8000/. The rover experience is
http://localhost:8000/#programs/01.

## Commands

| Command             | What it does                                                |
| ------------------- | ----------------------------------------------------------- |
| `npm run format`    | Format everything with Prettier                             |
| `npm run lint`      | ESLint (JavaScript) and Stylelint (CSS)                     |
| `npm run test:unit` | Unit tests for the rover model and story (`node --test`)    |
| `npm run check`     | Everything above, as a check. **Run it before every push.** |

## Structure

```
chronos-website/   the deployable site: index.html, page templates, styles, 3D code, assets, tests
rover-blender/     the editable Blender rover, its generator and the raw GLB export
docs/              the refactor plan and architecture decisions (docs/adr/)
```

More detail: [`chronos-website/README.md`](chronos-website/README.md) and
[`chronos-website/docs/architecture.md`](chronos-website/docs/architecture.md).

## How we work

- Work on a branch and open a pull request. `main` only changes through
  approved pull requests; the org's guardrails undo anything else.
- Fill in the pull request template. An admin of this repo approves.
- AI agents follow [`AGENTS.md`](AGENTS.md).
- The org's guide: https://github.com/chronos-space/.github/blob/main/CONTRIBUTING.md

## Third-party code

three.js 0.170.0 (MIT) is vendored under `chronos-website/assets/vendor/three/`
with its licence.
