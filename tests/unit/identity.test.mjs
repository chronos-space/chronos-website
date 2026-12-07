// src/data/identity.js: the one place Chronos's name and descriptions are
// written. They fit each platform's limit, and docs/ENTITY-FACTS.md shows
// them as they are (npm run facts).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  DESCRIPTION,
  NAME,
  ONE_LINE,
  LISTINGS,
  PROFILES,
  TAGLINE,
} from "../../src/data/identity.js";
import { rewrite } from "../../scripts/entity-facts.mjs";
import { ORGANIZATION } from "../../src/data/seo.js";

const length = (text) => [...text].length;

test("the texts fit LinkedIn, X and the Google Business Profile", () => {
  assert.ok(length(TAGLINE) <= 120, `tagline: ${length(TAGLINE)}`);
  assert.ok(length(ONE_LINE) <= 160, `one line: ${length(ONE_LINE)}`);
  const full = DESCRIPTION.join("\n\n");
  assert.ok(length(full) <= 750, `full: ${length(full)}`);
  for (const text of [TAGLINE, ONE_LINE, ...DESCRIPTION])
    assert.doesNotMatch(text, /Chronos Space|CHRONOS LAB|Chronos lab/);
});

test("the site's structured data uses them", () => {
  assert.equal(ORGANIZATION.name, NAME);
  assert.equal(ORGANIZATION.description, ONE_LINE);
});

test("docs/ENTITY-FACTS.md shows them as they are (run npm run facts)", () => {
  const file = path.resolve(import.meta.dirname, "../../docs/ENTITY-FACTS.md");
  const text = fs.readFileSync(file, "utf8");
  assert.equal(rewrite(text), text);
});

test("docs/ENTITY-FACTS.md lists the site's profiles with the same URLs", () => {
  const file = path.resolve(import.meta.dirname, "../../docs/ENTITY-FACTS.md");
  const text = fs.readFileSync(file, "utf8");
  // The table's rows as cells, compared as plain strings: a URL is never
  // turned into a regular expression, where its dots would match anything.
  const rows = text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split("|").map((cell) => cell.trim()));
  for (const [name, href] of [...PROFILES, ...LISTINGS]) {
    const row = rows.find((cells) => cells[1] === name);
    assert.ok(row, `no row for ${name}`);
    assert.equal(row[2], `\`${href}\``, name);
  }
});
