// Playwright: browser tests (e2e) and visual tests (visual-baseline, visual).
// Run them with `npm run test:e2e` and `npm run test:visual`.
import fs from "node:fs";
import { defineConfig } from "@playwright/test";
import { ROUTING, SITE_DIR } from "./tests/site.js";

// Ports can be changed to run two test sessions side by side.
const SITE_PORT = Number(process.env.SITE_PORT || 4173);
const BASELINE_PORT = Number(process.env.BASELINE_PORT || 4174);
const SITE = `http://127.0.0.1:${SITE_PORT}`;
const BASELINE = `http://127.0.0.1:${BASELINE_PORT}`;

// Set by scripts/test-visual.mjs, after scripts/prepare-baseline.mjs.
const visual = process.env.CHRONOS_VISUAL === "1";
const baseline = visual
  ? JSON.parse(fs.readFileSync(".cache/ui-baseline/current.json", "utf8"))
  : null;

// Rendering that is the same on every run of a machine: software WebGL
// (SwiftShader), every raster finished before a frame is drawn, images decoded
// before they're drawn, and grayscale text.
const launchOptions = {
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--run-all-compositor-stages-before-draw",
    "--disable-checker-imaging",
    "--disable-threaded-animation",
    "--disable-threaded-scrolling",
    "--disable-partial-raster",
    "--disable-lcd-text",
    "--disable-gpu-rasterization",
    "--font-render-hinting=none",
  ],
};

export default defineConfig({
  // How many browsers run at once. Each one draws the 3D on the processor
  // (software WebGL, above), so on a laptop Playwright's default (half the
  // processor's threads) starves them, and the 3D pages time out. A quarter
  // leaves each browser enough. CI keeps the default. E2E_WORKERS overrides
  // both, e.g. E2E_WORKERS=1 on a slow laptop.
  workers: process.env.E2E_WORKERS || (process.env.CI ? undefined : "25%"),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  // In CI each failed test runs once more. Two browsers draw software WebGL
  // side by side there, and the heaviest 3D pages (the home journey, the
  // Programs exhibits, the rover) sometimes starve each other's frames past a
  // wait. A test that fails twice is a real failure; one that passes on the
  // second try shows as "flaky" in the report. Laptops don't retry.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  snapshotPathTemplate: ".cache/visual/expected/{arg}{ext}",
  use: {
    browserName: "chromium",
    // Playwright's own Chromium by default. PLAYWRIGHT_CHANNEL=chrome uses the
    // installed Google Chrome instead (no download).
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    launchOptions,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "e2e",
      testDir: "tests/e2e",
      fullyParallel: true,
      use: { baseURL: SITE },
      metadata: { routing: ROUTING },
    },
    {
      name: "visual-baseline",
      testDir: "tests/visual",
      use: { baseURL: BASELINE },
      metadata: { routing: baseline?.routing },
    },
    {
      name: "visual",
      testDir: "tests/visual",
      use: { baseURL: SITE },
      metadata: { routing: ROUTING },
    },
  ],
  webServer: [
    {
      command: `node scripts/serve.mjs "${SITE_DIR}" --port ${SITE_PORT}`,
      url: `${SITE}/`,
      reuseExistingServer: false,
    },
    ...(baseline
      ? [
          {
            command: `node scripts/serve.mjs "${baseline.dir}" --port ${BASELINE_PORT}`,
            url: `${BASELINE}/`,
            reuseExistingServer: false,
          },
        ]
      : []),
  ],
});
