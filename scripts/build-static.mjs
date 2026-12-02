#!/usr/bin/env node
// Build the site into dist/, the folder Cloudflare serves.
//
// For now the site needs no build: this copies chronos-website/ without its
// docs. Phase 5 of the refactor plan replaces this with `astro build`.
// SITE_ENV=preview marks the build as a preview: search engines are told not
// to index it (meta tag and X-Robots-Tag header).
import fs from "node:fs";
import path from "node:path";

const SRC = "chronos-website";
const OUT = "dist";
const SKIP = new Set(["README.md", "docs"]);

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, {
  recursive: true,
  filter: (src) => !SKIP.has(path.relative(SRC, src).split(path.sep)[0]),
});

if (process.env.SITE_ENV === "preview") {
  const index = path.join(OUT, "index.html");
  const html = fs.readFileSync(index, "utf8");
  fs.writeFileSync(
    index,
    html.replace("<head>", '<head>\n<meta name="robots" content="noindex">'),
  );
  fs.writeFileSync(path.join(OUT, "_headers"), "/*\n  X-Robots-Tag: noindex\n");
}
console.log(
  `Built ${OUT}/${process.env.SITE_ENV === "preview" ? " (preview: noindex)" : ""}`,
);
