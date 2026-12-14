// A paragraph's short form on a phone (Rami, 2026-12-14: no "More" button on
// mobile, "just reduce the text"). It keeps the first whole sentences, as
// many as fit in about three and a half lines, and the rest is left out on a
// phone only. When even the first sentence is longer than that, it ends at
// its colon or semicolon if one comes early enough, or else keeps just that
// sentence; one long sentence alone stays whole.
//
// Pure, so both sides use it: PageHead.astro makes the title's lead short
// when the page is built (it's on the first screen, and shortening it after
// the first paint would move everything under it), and phone.js shortens the
// paragraphs further down in the browser.

// About three and a half lines at 390 px.
const LONG = 150;
// A colon or semicolon this far in can end the short form of one long
// sentence; closer to the start it would leave too little.
const EARLIEST_STOP = 30;
// A first sentence up to this long is the short form on its own.
const FIRST_MAX = 240;

/**
 * Where a paragraph's short form ends, as an index into its text: after its
 * last whole sentence within LONG characters; or, when the first sentence is
 * longer, at its colon or semicolon (stop: a full stop takes its place), or
 * after it. Null leaves the paragraph whole.
 * @param {string} text
 * @returns {{ at: number, stop: boolean } | null}
 */
export function cutPoint(text) {
  const from = text.length - text.trimStart().length;
  if (text.trim().length <= LONG) return null;
  const ends = [...text.matchAll(/[.!?](?=\s+["“(]?[A-Z0-9])/g)].map(
    (m) => (m.index ?? 0) + 1,
  );
  const fits = ends.filter((end) => end - from <= LONG);
  if (fits.length) return { at: fits[fits.length - 1], stop: false };
  const first = ends[0] ?? text.length;
  const stop = text.slice(0, Math.min(first, from + LONG)).search(/[:;]\s/);
  if (stop - from >= EARLIEST_STOP) return { at: stop, stop: true };
  if (ends.length && first - from <= FIRST_MAX)
    return { at: first, stop: false };
  return null;
}
