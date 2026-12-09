// The footer's curtain (src/components/redesign/Footer.astro): how much of
// the footer the lifting page has revealed, 0 to 1, as --p, which raises the
// wordmark and moves the light across it.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function startCurtain() {
  const foot = document.getElementById("curtain");
  const main = document.getElementById("app");
  if (!foot || !main) return;
  const bar = document.querySelector(".bar");
  let queued = 0;
  const inner = foot.querySelector(".curtain-in");
  const word = foot.querySelector(".curtain-word");
  // The footer is exactly the space under the navbar. When the wordmark
  // doesn't fit under the words, it bleeds further off the bottom (.tight);
  // when not even a third of it would show, the footer is a plain block at
  // the end of the page instead (.flat).
  const fit = () => {
    foot.classList.remove("flat", "tight");
    const room = innerHeight - (bar?.offsetHeight ?? 0);
    const style = getComputedStyle(inner);
    const gap = parseFloat(style.rowGap) || 0;
    const above =
      (parseFloat(style.paddingTop) || 0) +
      [...inner.children]
        .filter((el) => el !== word)
        .reduce((sum, el) => sum + el.offsetHeight + gap, 0);
    const wordmark = word.offsetHeight;
    if (above + wordmark * 0.35 > room) foot.classList.add("flat");
    else if (above + wordmark > room) foot.classList.add("tight");
  };
  const update = () => {
    queued = 0;
    if (reduced.matches || foot.classList.contains("flat")) {
      foot.style.setProperty("--p", "1");
      return;
    }
    const shown = innerHeight - main.getBoundingClientRect().bottom;
    const p = Math.min(1, Math.max(0, shown / foot.offsetHeight));
    foot.style.setProperty("--p", p.toFixed(3));
  };
  const ask = () => {
    if (!queued) queued = requestAnimationFrame(update);
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => {
    fit();
    update();
  });
  fit();
  update();
}
