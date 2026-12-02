#!/usr/bin/env node
// After `astro build`: on a preview build (SITE_ENV=preview), tell search
// engines not to index the site with an X-Robots-Tag header on every response.
// (The pages also get a robots meta tag; see src/pages.)
import fs from "node:fs";

if (process.env.SITE_ENV === "preview") {
  const file = "dist/_headers";
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  fs.writeFileSync(file, `/*\n  X-Robots-Tag: noindex\n\n${existing}`);
  console.log("Preview build: noindex header added.");
}
