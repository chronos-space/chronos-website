#!/usr/bin/env node
// Copies the name and descriptions from src/data/identity.js into
// docs/ENTITY-FACTS.md, between its "identity" markers, for whoever updates
// the profiles (LinkedIn, X, GitHub, Google). identity.js is the one place
// they are written.
//
//   npm run facts            rewrite the section
//   npm run facts -- --check only say whether it is up to date (exit 1 if not)
import fs from "node:fs";
import path from "node:path";
import {
  ALTERNATE_NAME,
  DESCRIPTION,
  NAME,
  ONE_LINE,
  TAGLINE,
} from "../src/data/identity.js";

const FILE = path.resolve(import.meta.dirname, "..", "docs", "ENTITY-FACTS.md");
const START =
  "<!-- identity:start (written by npm run facts from src/data/identity.js) -->";
const END = "<!-- identity:end -->";

const quote = (text) =>
  text
    .split("\n")
    .map((l) => `> ${l}`.trimEnd())
    .join("\n");
const chars = (text) => `${[...text].length} characters`;

/** The section, as `npm run facts` writes it. */
export function section() {
  const full = DESCRIPTION.join("\n\n");
  return [
    START,
    "",
    `**Name:** ${NAME}. **Alternate name** (structured data only): ${ALTERNATE_NAME}.`,
    "",
    `**Tagline** (LinkedIn tagline, X bio's first line; ${chars(TAGLINE)}, at most 120):`,
    "",
    quote(TAGLINE),
    "",
    `**One line** (bios, directory summaries, the home page's description; ${chars(ONE_LINE)}, at most 160):`,
    "",
    quote(ONE_LINE),
    "",
    `**Full** (Google Business Profile, LinkedIn "About", Crunchbase, Kompass, llms.txt; ${chars(full)}, at most 750):`,
    "",
    quote(full),
    "",
    END,
  ].join("\n");
}

/** The file with its identity section replaced. */
export function rewrite(text) {
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 || to < 0) throw new Error(`${FILE} has no identity markers`);
  return text.slice(0, from) + section() + text.slice(to + END.length);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = fs.readFileSync(FILE, "utf8");
  const next = rewrite(text);
  if (process.argv.includes("--check")) {
    if (next !== text) {
      console.error("docs/ENTITY-FACTS.md is out of date: run npm run facts");
      process.exit(1);
    }
    console.log("docs/ENTITY-FACTS.md matches src/data/identity.js");
  } else {
    fs.writeFileSync(FILE, next);
    console.log("Updated docs/ENTITY-FACTS.md from src/data/identity.js");
  }
}
