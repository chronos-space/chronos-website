// On a phone, a sentence that reads as one line on a desktop becomes a block.
// So, on phones only, long text is folded: a long paragraph shows three
// lines and a "More" button; a section of several paragraphs shows its
// first and a "Read more" button; a long list of tags shows its first five
// and "+N more". The text stays in the page (for search
// engines and for anyone who opens it), and nothing changes on a desktop.
const phone = matchMedia("(max-width: 760px)");

// Paragraphs that can run long on a phone, folded past this many characters
// (about three and a half lines at 390 px).
const LONG = 150;
// A list of tags longer than this shows its first few and "+N more".
const CHIPS = 6;
const CHIPS_SHOWN = 5;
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
  ".page-prose > p",
].join(", ");

let n = 0;
const button = (label, controls) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "fold-more";
  b.textContent = label;
  b.setAttribute("aria-expanded", "false");
  b.setAttribute("aria-controls", controls);
  return b;
};
const idOf = (el) => (el.id ||= `fold-${++n}`);

export function startPhoneText() {
  if (!phone.matches) return;
  // A section of several paragraphs: its first, then the rest on request.
  for (const prose of document.querySelectorAll(".page-prose")) {
    const paras = [...prose.children].filter((el) => el.tagName === "P");
    if (paras.length < 3 || prose.closest(".fold-done")) continue;
    prose.classList.add("folded", "fold-done");
    const more = button("Read more", idOf(prose));
    paras[0].after(more);
    more.addEventListener("click", () => {
      const open = prose.classList.toggle("folded") === false;
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "Read less" : "Read more";
    });
  }
  // A long paragraph: three lines, then the rest on request.
  for (const p of document.querySelectorAll(SINGLE)) {
    if (p.closest(".folded") || p.classList.contains("fold")) continue;
    if (p.textContent.replace(/\s+/g, " ").trim().length <= LONG) continue;
    p.classList.add("fold");
    const more = button("More", idOf(p));
    p.after(more);
    more.addEventListener("click", () => {
      const open = p.classList.toggle("fold") === false;
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "Less" : "More";
    });
  }
  // A long list of tags: its first few, then the rest on request.
  for (const list of document.querySelectorAll("ul.chips, ul.reel-kit")) {
    const items = [...list.children];
    if (items.length <= CHIPS) continue;
    const rest = items.slice(CHIPS_SHOWN);
    rest.forEach((li) => li.classList.add("fold-chip"));
    list.classList.add("chips-folded");
    const li = document.createElement("li");
    li.className = "fold-chips";
    const more = button(`+${rest.length} more`, idOf(list));
    li.append(more);
    list.append(li);
    more.addEventListener("click", () => {
      list.classList.remove("chips-folded");
      li.remove();
    });
  }
}
