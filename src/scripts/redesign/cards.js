// The Services page's cards (ServiceCards.astro): with a mouse, a card's
// object turns as the pointer moves across its picture, like the homepage
// reel's. Its frames load the first time the pointer comes onto the card,
// so a visitor who only reads loads none. Touch screens and reduced motion
// keep the stills.
import { Turntable } from "./lab.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");

export function startCards() {
  const root = document.querySelector("[data-cards]");
  if (!root || reduced.matches) return;
  let films = null;
  const loadFilms = () =>
    (films ??= import("../exhibit-frames.js").then((m) => m.films));

  for (const card of root.querySelectorAll(".svc")) {
    const canvas = card.querySelector("canvas[data-spin]");
    const vis = card.querySelector(".svc-vis");
    if (!canvas || !vis) continue;
    let table = null;
    let wanted = 0.5;
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !fine.matches || table) return;
      loadFilms().then((all) => {
        const film = all[canvas.dataset.spin];
        if (!film || table) return;
        table = new Turntable(canvas, film.frames);
        table.set(wanted);
      });
    });
    vis.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = vis.getBoundingClientRect();
      wanted = 0.1 + ((e.clientX - r.left) / r.width) * 0.8;
      table?.set(wanted);
    });
  }
}
