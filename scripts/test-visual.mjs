#!/usr/bin/env node
// Visual tests: screenshot the approved UI and this version the same way, in
// the same browser, and require them to match.
//
//   npm run test:visual [-- extra Playwright options]
//
// The approved UI is the `ui-baseline` tag, or UI_BASELINE=<git ref>.
// VISUAL_MAX_DIFF_RATIO=0.001 allows up to 0.1% of pixels to differ: only for
// pull requests that change nothing but asset encoding, with the owners'
// approval (see AGENTS.md).
//
// Chrome very occasionally rasterizes text a little differently from one page
// load to the next. So when pages differ, they're captured again from both
// sites and compared once more: a real change fails twice, noise doesn't.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const RESULTS = ".cache/visual/results.json";
const env = { ...process.env, CHRONOS_VISUAL: "1" };
const extra = process.argv.slice(2);

// No shell, on Windows too: a shell would split the --grep pattern below.
// Node scripts and Playwright's CLI run with this same Node.
function run(cmd, args, more = {}) {
  return spawnSync(cmd, args, {
    stdio: "inherit",
    env: { ...env, ...more },
  }).status;
}
const PLAYWRIGHT_CLI = path.join(
  "node_modules",
  "@playwright",
  "test",
  "cli.js",
);
const playwright = (args, more) =>
  run(process.execPath, [PLAYWRIGHT_CLI, "test", ...args], more);
// Playwright matches --grep against "project file describe title [tags]".
const grepFor = (titles) =>
  `(^| )(${titles.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})( |$)`;

function failedTitles() {
  const report = JSON.parse(fs.readFileSync(RESULTS, "utf8"));
  const titles = [];
  const walk = (suite, path) => {
    for (const child of suite.suites ?? [])
      walk(child, child.title ? [...path, child.title] : path);
    for (const spec of suite.specs ?? [])
      if (!spec.ok) titles.push([...path, spec.title].join(" "));
  };
  for (const suite of report.suites) walk(suite, []);
  return titles;
}

if (run(process.execPath, ["scripts/prepare-baseline.mjs"]) !== 0)
  process.exit(1);

// 1. Screenshots of the approved UI become the expected images...
if (
  playwright([
    "--project=visual-baseline",
    "--update-snapshots=all",
    "--reporter=dot",
  ]) !== 0
)
  process.exit(1);

// 2. ...and this version must match them.
const reporter = ["--reporter=list,json"];
if (
  playwright(["--project=visual", ...reporter, ...extra], {
    PLAYWRIGHT_JSON_OUTPUT_NAME: RESULTS,
  }) === 0
)
  process.exit(0);

// 3. Double-check what differed, with fresh captures of both.
const titles = failedTitles();
if (!titles.length) process.exit(1);
console.log(
  `\nDouble-checking ${titles.length} page(s) with fresh captures: ${titles.join(", ")}\n`,
);
const grep = `--grep=${grepFor(titles)}`;
if (
  playwright([
    "--project=visual-baseline",
    "--update-snapshots=all",
    "--reporter=dot",
    grep,
  ]) !== 0
)
  process.exit(1);
process.exit(playwright(["--project=visual", grep, ...extra]) === 0 ? 0 : 1);
