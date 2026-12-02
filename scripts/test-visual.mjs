#!/usr/bin/env node
// Visual tests: screenshot the approved UI and this version the same way, in
// the same browser, and require them to match pixel for pixel.
//
//   npm run test:visual [-- extra Playwright options]
//
// The approved UI is the `ui-baseline` tag, or UI_BASELINE=<git ref>.
// VISUAL_MAX_DIFF_RATIO=0.001 allows up to 0.1% of pixels to differ: only for
// pull requests that change nothing but asset encoding, with the owners'
// approval (see AGENTS.md).
import { spawnSync } from "node:child_process";

const env = { ...process.env, CHRONOS_VISUAL: "1" };
const shell = process.platform === "win32";
const step = (cmd, args) => {
  const { status } = spawnSync(cmd, args, { stdio: "inherit", env, shell });
  if (status !== 0) process.exit(status ?? 1);
};

step(process.execPath, ["scripts/prepare-baseline.mjs"]);
// 1. Screenshots of the approved UI become the expected images...
step("npx", [
  "playwright",
  "test",
  "--project=visual-baseline",
  "--update-snapshots=all",
  "--reporter=dot",
]);
// 2. ...and this version must match them.
step("npx", [
  "playwright",
  "test",
  "--project=visual",
  ...process.argv.slice(2),
]);
