// The Services page's fields of work (FieldIndex.astro): the row pointed at
// or tapped opens and its object turns on the stage beside the list; the
// object follows the pointer across the stage, a drag on a touch screen, or
// swings slowly by itself. Arriving at /services/#<field> opens that row.
// With reduced motion the objects stay as their stills.
import { Turntable } from "./lab.js";
import { jumpToY, scrollToY } from "./scroll.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");

export function startFields() {
  const root = document.querySelector("[data-fields]");
  if (!root) return;
  root.classList.add("live");
  const rows = [...root.querySelectorAll(".fi-row")];
  const objs = [...root.querySelectorAll(".fi-obj")];
  const stage = root.querySelector(".fi-stage");
  const turntables = new Map(); // field id → Turntable
  let active = 0;
  const current = () => turntables.get(rows[active].id);

  const pick = (i) => {
    active = i;
    rows.forEach((r, k) => {
      r.classList.toggle("on", k === i);
      r.querySelector(".fi-head").setAttribute(
        "aria-expanded",
        String(k === i),
      );
    });
    objs.forEach((o, k) => o.classList.toggle("on", k === i));
  };
  rows.forEach((row, i) => {
    const head = row.querySelector(".fi-head");
    head.addEventListener("click", () => pick(i));
    head.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && fine.matches) pick(i);
    });
  });
  // Arriving at /services/#<field> (or following such a link here): open
  // it, then bring it into view, since the rows above it just closed.
  const fromHash = (first = false) => {
    const i = rows.findIndex(
      (r) => `#${r.id}` === decodeURIComponent(location.hash),
    );
    if (i < 0) return;
    pick(i);
    // After the rows above have closed (0.45 s), under the navbar and, on a
    // phone, under the sticky stage too.
    setTimeout(() => {
      const bar = document.querySelector(".bar")?.offsetHeight ?? 0;
      const side = root.querySelector(".fi-side");
      const cs = getComputedStyle(side);
      // On a phone the stage sits above the list, stuck under the navbar.
      const stacked =
        cs.position === "sticky" && side.getBoundingClientRect().left < 40;
      const over = stacked
        ? (parseFloat(cs.top) || bar) + side.offsetHeight + 16
        : bar + 16;
      const y = rows[i].getBoundingClientRect().top + scrollY - over;
      if (first) jumpToY(y);
      else scrollToY(y);
    }, 480);
  };
  addEventListener("hashchange", () => fromHash());
  fromHash(true);
  if (rows.every((r) => !r.classList.contains("on"))) pick(0);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.add("ready")),
  );

  if (reduced.matches || !("IntersectionObserver" in window)) return;

  // The frames, once the list is near.
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      import("../exhibit-frames.js").then(({ films }) => {
        objs.forEach((o) => {
          const canvas = o.querySelector("canvas[data-spin]");
          const film = canvas && films[canvas.dataset.spin];
          if (film)
            turntables.set(o.dataset.field, new Turntable(canvas, film.frames));
        });
      });
    },
    { rootMargin: "600px" },
  );
  near.observe(root);

  // The pointer turns it; a drag on a touch screen; else a slow swing.
  let hand = false;
  let drag = null;
  const at = (e) => {
    const r = stage.getBoundingClientRect();
    return (e.clientX - r.left) / r.width;
  };
  stage.addEventListener("pointermove", (e) => {
    const t = current();
    if (!t) return;
    if (e.pointerType === "mouse") {
      hand = true;
      t.set(at(e));
    } else if (drag) t.set(drag.t + (at(e) - drag.x) * 1.4);
  });
  stage.addEventListener("pointerdown", (e) => {
    const t = current();
    if (e.pointerType === "mouse" || !t) return;
    hand = true;
    drag = { x: at(e), t: t.t };
  });
  const letGo = () => {
    hand = false;
    drag = null;
  };
  stage.addEventListener("pointerleave", letGo);
  stage.addEventListener("pointercancel", letGo);
  stage.addEventListener("pointerup", () => (drag = null));
  let visible = false;
  let frame = 0;
  const swing = (time) => {
    frame = 0;
    if (!visible) return;
    const t = current();
    if (t && !hand)
      t.set(t.t + (0.5 + 0.4 * Math.sin(time / 2600) - t.t) * 0.08);
    frame = requestAnimationFrame(swing);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(swing);
  }).observe(stage);
}
