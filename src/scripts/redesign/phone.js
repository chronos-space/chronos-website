// On a phone, a sentence that reads as one line on a desktop becomes a block.
// So, on phones only, a long paragraph is shortened: it keeps its first whole
// sentences, as many as fit in about three and a half lines, and leaves the
// rest out. There is no "More" button (Rami, 2026-12-14: "instead of showing
// more on mobile just reduce the text"). When even the first sentence is
// longer than that, it ends at its colon or semicolon if it has one early
// enough, or else keeps just that sentence; one long sentence alone stays
// whole. The words left out stay in the page, hidden on a phone only (for
// search engines, and in case the phone turns sideways), and nothing changes
// on a desktop. Sections of several paragraphs and lists of tags show whole.
const phone = matchMedia("(max-width: 760px)");

// About three and a half lines at 390 px.
const LONG = 150;
// A colon or semicolon this far in can end the short form of one long
// sentence; closer to the start it would leave too little.
const EARLIEST_STOP = 30;
// A first sentence up to this long is the short form on its own.
const FIRST_MAX = 240;
const SINGLE = [
  ".page-lead",
  ".head-row .lead",
  ".page-cols .lead",
  ".svc-lead",
  ".program-about",
  ".program .info > p",
  ".person p:last-child",
  ".now .txt p",
  ".reel-copy p",
  ".prog-body > p:not(.prog-meta, .prog-status)",
].join(", ");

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

/** The text node and offset at a character of an element's text. */
function pointAt(el, at) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let seen = 0;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const length = node.textContent.length;
    if (seen + length >= at) return { node, offset: at - seen };
    seen += length;
  }
  return null;
}

/** Leave out the rest of a paragraph on a phone, after its short form. */
function shorten(p) {
  const cut = cutPoint(p.textContent);
  const start = cut && pointAt(p, cut.at);
  if (!start) return;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(p, p.childNodes.length);
  const rest = document.createElement("span");
  rest.className = "phone-rest";
  rest.append(range.extractContents());
  if (cut.stop) {
    const stop = document.createElement("span");
    stop.className = "phone-stop";
    stop.setAttribute("aria-hidden", "true");
    stop.textContent = ".";
    p.append(stop);
  }
  p.append(rest);
  p.classList.add("shortened");
}

export function startPhoneText() {
  if (!phone.matches) return;
  for (const p of document.querySelectorAll(SINGLE))
    if (!p.classList.contains("shortened")) shorten(p);
}
