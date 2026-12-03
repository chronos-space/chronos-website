#!/usr/bin/env node
// Lighthouse CI with Playwright's Chromium, so nothing else needs installing.
//   npm run lhci        settings in lighthouserc.cjs
import { spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

// PLAYWRIGHT_CHANNEL=chrome (tests with the installed Chrome, no downloaded
// Chromium): let Lighthouse find the installed Chrome too.
const env = { ...process.env };
if (!env.CHROME_PATH && !env.PLAYWRIGHT_CHANNEL)
  env.CHROME_PATH = chromium.executablePath();
const { status } = spawnSync("npx", ["lhci", "autorun"], {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});
process.exit(status ?? 1);
