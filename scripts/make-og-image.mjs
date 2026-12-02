#!/usr/bin/env node
// Make the link-preview image (Open Graph, 1200×630) from the real home page,
// so it always matches the site. Run after `npm run build`:
//   node scripts/make-og-image.mjs
// Writes public/og/chronos.jpg. Commit it; it isn't shown on the site.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { open } from "../tests/visual/capture.js";

const PORT = 4180;
const server = spawn(
  process.execPath,
  ["scripts/serve.mjs", "dist", "--port", String(PORT)],
  {
    stdio: "ignore",
  },
);
try {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  await open(page, `http://127.0.0.1:${PORT}/`);
  await page.clock.runFor(3000);
  await page.waitForTimeout(600);
  fs.mkdirSync("public/og", { recursive: true });
  await page.screenshot({
    path: "public/og/chronos.jpg",
    type: "jpeg",
    quality: 85,
  });
  await browser.close();
  console.log(
    `public/og/chronos.jpg: ${fs.statSync("public/og/chronos.jpg").size} bytes`,
  );
} finally {
  server.kill();
}
