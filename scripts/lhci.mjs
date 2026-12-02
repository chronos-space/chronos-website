#!/usr/bin/env node
// Lighthouse CI with Playwright's Chromium, so nothing else needs installing.
//   npm run lhci        settings in lighthouserc.cjs
import { spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

const env = {
  ...process.env,
  CHROME_PATH: process.env.CHROME_PATH || chromium.executablePath(),
};
const { status } = spawnSync("npx", ["lhci", "autorun"], {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});
process.exit(status ?? 1);
