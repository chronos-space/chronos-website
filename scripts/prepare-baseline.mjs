#!/usr/bin/env node
// Put the approved UI in .cache/ui-baseline, ready to serve, for the visual
// tests to compare against.
//
// The approved UI is the git ref in UI_BASELINE (default: the `ui-baseline`
// tag). A ref from before the Astro move is served as is; a later one is
// built first. Writes .cache/ui-baseline/current.json: { ref, sha, dir, routing }.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ref = process.env.UI_BASELINE || "ui-baseline";
const base = path.resolve(".cache/ui-baseline");
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, {
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
    ...opts,
  });

let sha;
try {
  sha = run("git", ["rev-parse", "--verify", `${ref}^{commit}`]).trim();
} catch {
  console.error(
    `Can't find the approved UI "${ref}". Fetch it with: git fetch origin tag ${ref}`,
  );
  process.exit(1);
}

const dir = path.join(base, sha);
const ready = path.join(dir, ".ready.json");
if (!fs.existsSync(ready)) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(base, `${sha}.tar`);
  run("git", ["archive", "--format=tar", "-o", tar, sha]);
  run("tar", ["-xf", tar, "-C", dir]);
  fs.rmSync(tar);

  let info;
  if (fs.existsSync(path.join(dir, "chronos-website", "index.html"))) {
    info = { serve: "chronos-website", routing: "hash" };
  } else {
    console.log(`Building the approved UI (${ref}, ${sha.slice(0, 7)})...`);
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const opts = {
      cwd: dir,
      stdio: "inherit",
      shell: process.platform === "win32",
    };
    execFileSync(npm, ["ci", "--no-audit", "--no-fund"], opts);
    execFileSync(npm, ["run", "build"], opts);
    info = { serve: "dist", routing: "path" };
  }
  fs.writeFileSync(ready, JSON.stringify(info));
}

const info = JSON.parse(fs.readFileSync(ready, "utf8"));
const current = {
  ref,
  sha,
  dir: path.join(dir, info.serve),
  routing: info.routing,
};
fs.writeFileSync(
  path.join(base, "current.json"),
  JSON.stringify(current, null, 2),
);
console.log(`Approved UI: ${ref} (${sha.slice(0, 7)}), ${info.routing} routes`);
