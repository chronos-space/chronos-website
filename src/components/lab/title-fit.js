// The typesetting behind Title.astro, done once at build time on the
// headline's HTML.
import { ADVANCE, ADVANCE_FALLBACK } from "../../data/space-grotesk.js";

const TRACKING = -0.03; // em per character, as the CSS sets it
// A written line longer than this isn't squeezed onto one line (it would be
// tiny): it is fitted to two balanced lines instead, with room for where the
// words fall.
const MAX_FIT_EM = 13.5;
const TWO_LINE_SLACK = 1.15;
const NBSP = String.fromCharCode(160);
const ENTITIES = { "&amp;": "&", "&nbsp;": " ", "&#39;": "'", "&quot;": '"' };

// The text of a piece of headline HTML, only to measure it: it is never put
// back into the page. Everything from a "<" to the next ">" is markup.
function textOf(html) {
  let text = "";
  let inTag = false;
  for (const c of html) {
    if (c === "<") inTag = true;
    else if (c === ">") inTag = false;
    else if (!inTag) text += c;
  }
  return text;
}

const plain = (html) =>
  textOf(html)
    .replace(/&[#\w]+;/g, (e) => ENTITIES[e] ?? "x")
    .replace(/\s+/g, " ")
    .trim();

const width = (line) =>
  [...line].reduce((sum, c) => sum + (ADVANCE[c] ?? ADVANCE_FALLBACK), 0) +
  TRACKING * Math.max(0, line.length - 1);

// The width a written line needs: all of it, or half (two lines) when long.
const needs = (line) => {
  const w = width(line);
  return w <= MAX_FIT_EM ? w : Math.min(MAX_FIT_EM, (w / 2) * TWO_LINE_SLACK);
};

/** The fit-N class for a headline (N = the width its longest written line
 *  needs, in half ems). Each <br> is a written line; in development Astro
 *  adds attributes to it, hence the loose match. */
export function fitClass(html) {
  const lines = html
    .split(/<br\b[^>]*>/i)
    .map(plain)
    .filter(Boolean);
  const longest = Math.max(0, ...lines.map(needs));
  return longest ? `fit-${Math.ceil(longest * 2)}` : null;
}

const letters = (word) => word.replace(/[^\p{L}\p{N}]/gu, "").length;

// Keeps short words with a neighbour inside one run of text: a word of one
// or two letters with the next ("A CONVERSATION", "TO STAY"), and a short
// last word with the one before ("FOR IT.").
function glueRun(text) {
  const words = [...text.matchAll(/\S+/g)];
  let out = text;
  // Walk the gaps from the end, so the indexes stay valid.
  for (let i = words.length - 1; i > 0; i--) {
    const before = words[i - 1];
    const after = words[i];
    const tie =
      letters(before[0]) <= 2 ||
      (i === words.length - 1 && letters(after[0]) <= 3);
    if (!tie) continue;
    const start = before.index + before[0].length;
    out = out.slice(0, start) + NBSP + out.slice(after.index);
  }
  return out;
}

/** The headline's HTML with its short words glued (never inside a tag). */
export function glue(html) {
  return html.replace(
    /(^|>)([^<]+)(?=<|$)/g,
    (_, open, text) => open + glueRun(text),
  );
}
