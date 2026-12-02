# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot,
Gemini and others) and for the people working with them in this repo.

<!-- chronos:org-rules:start (managed by chronos-space/.github: don't edit inside this block) -->

## Org rules (Chronos Space)

Claude Code loads the full rules automatically when a session starts. Other
agents: run this first, and follow what it prints:

```bash
bash "${XDG_CONFIG_HOME:-$HOME/.config}/git/chronos-guardrails/agent/session-start.sh"
```

The rules are also online:
https://github.com/chronos-space/.github/blob/main/guardrails/agent/RULES.md

The essentials:

1. **Never commit or push to `main`.** Work on a branch and open a pull request.
2. **Never get around the guards:** no `--no-verify`, no `CHRONOS_*`
   overrides, no `gh pr merge --admin`, and no edits to the guard workflows.
   If a guard blocks you, fix the cause or ask the human.
3. **No secrets** in code, commits, issues or pull requests.
4. **Fill in every section of the pull request template**, and tick or remove
   every checklist item. The `approval` check stays yellow until you do.
5. **File the bugs and future work you notice as GitHub issues**, labelled
   `type: ...` and `source: agent`, not as TODO comments.
6. **Run this repo's checks before you push** (see Commands below), and keep
   this file accurate when you change the project.

<!-- chronos:org-rules:end -->

## This project

**What it is:** the Chronos website: a static engineering-laboratory site with
real three.js exhibits and a scroll-controlled 3D rover.

**Stack:** Astro 7 (static output), plain JavaScript, three.js 0.187.0 from
npm, Node from `.nvmrc`. Hosting: Cloudflare Workers static assets (not
switched on yet). The planned move to Astro and Cloudflare is in
[`docs/REFACTOR-PLAN.md`](docs/REFACTOR-PLAN.md).

### Commands

| What                                           | Command                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| Install                                        | `npm ci` (Node from `.nvmrc`), then `npx playwright install chromium` once |
| Run locally                                    | `npm run dev` (http://localhost:4321/)                                     |
| The built site                                 | `npm run build && npm run serve` (http://127.0.0.1:4173/)                  |
| Format and lint                                | `npm run format`, `npm run lint`                                           |
| Test                                           | `npm run test:unit`, `npm run test:e2e`, `npm run test:visual`             |
| Quick loop                                     | `npm run check:fast`                                                       |
| **Everything CI runs (run before every push)** | `npm run check`                                                            |

### Structure

```
src/               the site: pages/, layouts/, components/, scripts/, three/, data/, styles/, assets/
public/            files served as they are
tests/             unit/, e2e/, visual/, and site.js (every page and its URL)
scripts/           static server, link check, visual-test and Lighthouse runners
rover-blender/     the editable Blender rover, its generator and the raw GLB export
docs/              architecture, the refactor plan, official content, decisions (docs/adr/)
```

### Conventions

- **Don't change how the site looks.** `npm run test:visual` compares every
  page with the approved UI (the `ui-baseline` tag) and must pass. Only an
  owner-approved UI change moves the tag; say so in the pull request.
- **Keep it accessible.** `tests/e2e/a11y.spec.js` (part of
  `npm run test:e2e`) runs axe with the WCAG 2.2 A and AA rules on every page
  and the 404 page, at desktop and phone sizes, and fails on any serious or
  critical issue. Fix the markup (ARIA, labels, `lang`) rather than skipping a
  rule. Only an issue that needs a visible change goes in its `KNOWN` list,
  with the elements and the reason, for the owners to decide. The "Skip to
  content" link stays the first focusable element on every page.
- Every page is listed once, in `src/data/routes.js`. The navigation, the
  old `#` redirects and every test read it from there.
- `src/layouts/BaseLayout.astro` keeps the original markup and whitespace
  (Prettier skips it). Edit it by hand and run the visual tests.
- Facts (programs, people, equipment) live in `src/data/site-content.js`;
  titles, descriptions and structured data in `src/data/seo.js`. Structured
  data only states what the page shows.
  Don't invent contact details, dates or results.
- Keep the rover GLB's node names and extras: `chronos-rover-model.js` needs
  them, and the tests check them.
- three.js is pinned to an exact version. Upgrade it in its own pull request:
  check the three.js migration guide for every release in between, keep the
  exhibits and the rover looking the same (set changed defaults back in code),
  and report how much each 3D canvas differs in `npm run test:visual`.
- Never edit `src/assets/models/chronos/chronos_rover.glb` by hand: change the
  Blender export in `rover-blender/` and run `npm run model:optimize`.
- Stay within the budgets (`npm run test:budgets`, `npm run lhci`): no
  three.js on pages without 3D, one stylesheet, self-hosted fonts only.
- The Content-Security-Policy (`public/_headers`) allows no inline styles and
  only inline scripts whose hash the build adds. Don't add `style="..."`
  attributes or `<style>` tags; use the stylesheets.
- Lint rules are on unless `eslint.config.js` or `.stylelintrc.json` turns
  them off with a reason. Fix the code rather than turning a rule off.
