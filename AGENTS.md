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

**Stack:** buildless HTML, CSS and native ES modules; three.js 0.170.0
vendored under `chronos-website/assets/vendor/three/`. No hosting is set up
yet. The planned move to Astro and Cloudflare is in
[`docs/REFACTOR-PLAN.md`](docs/REFACTOR-PLAN.md).

### Commands

| What                                           | Command                                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Install                                        | `npm ci` (Node from `.nvmrc`)                                                               |
| Run locally                                    | `python3 -m http.server 8000 --directory chronos-website`, then open http://localhost:8000/ |
| Format and lint                                | `npm run format`, `npm run lint`                                                            |
| Test                                           | `npm run test:unit`                                                                         |
| **Everything CI runs (run before every push)** | `npm run check`                                                                             |

### Structure

```
chronos-website/   the deployable site: index.html, page templates, styles, 3D code, assets
tests/             unit/, e2e/, visual/, and site.js (every page and its URL)
scripts/           static server, link check, visual-test and Lighthouse runners
rover-blender/     the editable Blender rover, its generator and the raw GLB export
docs/              the refactor plan and decisions (docs/adr/)
```

### Conventions

- **Don't change how the site looks.** `npm run test:visual` compares every
  page with the approved UI (the `ui-baseline` tag) and must pass. Only an
  owner-approved UI change moves the tag; say so in the pull request.
- New pages go in `tests/site.js`, so every test covers them.
- Facts (programs, people, equipment) live in `chronos-website/site-content.js`.
  Don't invent contact details, dates or results.
- Keep the rover GLB's node names and extras: `chronos-rover-model.js` needs
  them, and the tests check them.
- Keep three.js at 0.170.0 until the planned upgrade (phase 10).
- Lint rules are on unless `eslint.config.js` or `.stylelintrc.json` turns
  them off with a reason. Fix the code rather than turning a rule off.
