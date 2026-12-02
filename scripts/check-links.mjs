#!/usr/bin/env node
// Check that every local link and asset referenced by the site's HTML exists.
//
//   node scripts/check-links.mjs [DIR]   (default: the site folder in tests/site.js)
//
// External links (https:, mailto:, tel:) aren't checked: they'd make the check
// depend on other people's servers.
import fs from "node:fs";
import path from "node:path";
import { SITE_DIR } from "../tests/site.js";

const root = path.resolve(process.argv[2] ?? SITE_DIR);
const htmlFiles = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html")) htmlFiles.push(full);
  }
})(root);

const exists = (file) => {
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  return (
    stat?.isFile() ||
    (stat?.isDirectory() && fs.existsSync(path.join(file, "index.html")))
  );
};

const broken = [];
let checked = 0;
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  for (const [, attr, value] of html.matchAll(
    /\s(href|src|srcset)="([^"]*)"/g,
  )) {
    for (const ref of attr === "srcset"
      ? value.split(",").map((s) => s.trim().split(/\s+/)[0])
      : [value]) {
      if (
        !ref ||
        ref.startsWith("#") ||
        /^[a-z][a-z0-9+.-]*:/i.test(ref) ||
        ref.startsWith("//")
      )
        continue;
      const clean = decodeURIComponent(ref.split(/[?#]/)[0]);
      const target = clean.startsWith("/")
        ? path.join(root, clean)
        : path.resolve(path.dirname(file), clean);
      checked++;
      if (!exists(target)) broken.push(`${path.relative(root, file)}: ${ref}`);
    }
  }
}

if (broken.length) {
  console.error(`Broken links (${broken.length}):\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `Links: ${checked} local links in ${htmlFiles.length} pages, none broken.`,
);
