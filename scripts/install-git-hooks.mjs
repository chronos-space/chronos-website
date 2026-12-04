#!/usr/bin/env node
// Installs this repo's git hooks: `npm ci` and `npm install` run it (the
// "prepare" script), and running it again changes nothing.
//
//   pre-commit  scripts/git-hooks/pre-commit  (staged files only, seconds)
//   pre-push    scripts/git-hooks/pre-push    (the quick checks)
//
// It writes a small shim into the repo's hooks folder,
// $(git rev-parse --git-common-dir)/hooks, which every worktree shares. The
// shim runs the tracked script of the checkout git runs it in, so changes to
// the scripts apply without installing again, and branches from before the
// hooks existed run nothing.
//
// The org's guardrails are global git hooks (global core.hooksPath) that hand
// over to this folder. So this never sets core.hooksPath: a repo-level
// core.hooksPath would switch the guardrails off.
//
// It does nothing when:
// - CI is set;
// - this package isn't the top of its git checkout, e.g. the old versions of
//   the site that the visual tests extract under .cache/ and install;
// - a hook is already there and isn't one of these shims (it says how to
//   combine them instead).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOOKS = ["pre-commit", "pre-push"];
const MARKER = "managed by chronos-website scripts/install-git-hooks.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const say = (line) => console.log(`[git-hooks] ${line}`);

const shim = (name) =>
  [
    "#!/bin/sh",
    `# ${MARKER}`,
    `# Runs scripts/git-hooks/${name} of the checkout git runs it in. To change`,
    "# what it does, edit that file; `npm ci` writes this one again.",
    "top=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0",
    `hook="$top/scripts/git-hooks/${name}"`,
    "# Branches from before the hooks existed have nothing to run.",
    '[ -f "$hook" ] || exit 0',
    'exec sh "$hook" "$@"',
    "",
  ].join("\n");

function git(...args) {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

// The same folder? (Git prints C:/x on Windows, Node C:\x; symlinks, case.)
function samePath(a, b) {
  const norm = (p) => {
    const real = fs.realpathSync.native(path.resolve(p));
    return process.platform === "win32" ? real.toLowerCase() : real;
  };
  try {
    return norm(a) === norm(b);
  } catch {
    return false;
  }
}

function main() {
  if (process.env.CI) {
    say("CI is set: not installing git hooks.");
    return;
  }
  const top = git("rev-parse", "--show-toplevel");
  if (!top) {
    say("Not a git checkout: not installing git hooks.");
    return;
  }
  if (!samePath(top, root)) {
    say(`Not installing git hooks: ${root} is inside another checkout.`);
    return;
  }

  const common =
    git("rev-parse", "--path-format=absolute", "--git-common-dir") ||
    git("rev-parse", "--git-common-dir");
  const dir = path.resolve(root, common, "hooks");
  fs.mkdirSync(dir, { recursive: true });

  for (const name of HOOKS) {
    const file = path.join(dir, name);
    const want = shim(name);
    const have = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (have !== null && !have.includes(MARKER)) {
      say(`${file} already exists and isn't ours, so it was left alone.`);
      say(`  To run both, add this line at the end of it:`);
      say(
        `    sh "$(git rev-parse --show-toplevel)/scripts/git-hooks/${name}" "$@"`,
      );
      if (name === "pre-push")
        say(
          `  It reads git's input on stdin: if your hook reads stdin too, save it (input=$(cat)) and pipe it on (printf '%s\\n' "$input" | sh ...).`,
        );
      say(`  Or move yours away and run  npm run prepare  again.`);
      continue;
    }
    if (have === want) {
      say(`${name}: already installed.`);
    } else {
      fs.writeFileSync(file, want);
      say(`${name}: ${have === null ? "installed" : "updated"} (${file}).`);
    }
    fs.chmodSync(file, 0o755);
  }

  // Warn about settings that keep git from running these hooks. Only warn:
  // core.hooksPath and the guardrails' settings are not this script's to
  // change.
  const local = git("config", "--local", "--get", "core.hooksPath");
  if (local) {
    say(`Warning: this repo sets core.hooksPath (${local}). It overrides`);
    say(`  the org's guardrail hooks, and git won't run the hooks above.`);
    say(`  Remove it:  git config --local --unset core.hooksPath`);
  }
  const previous = git(
    "config",
    "--global",
    "--get",
    "chronos.guard.previousHooksPath",
  );
  if (previous) {
    say(`Warning: the org's guardrails hand over to ${previous}`);
    say(`  (git config chronos.guard.previousHooksPath), not to ${dir},`);
    say(`  so git won't run the hooks above. Run the checks by hand before`);
    say(`  pushing (npm run check), or ask an org admin how to combine them.`);
  }
}

try {
  main();
} catch (error) {
  // Never fail `npm ci` over the hooks.
  say(`Couldn't install the git hooks: ${error.message}`);
}
