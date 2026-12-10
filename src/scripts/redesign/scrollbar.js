// The site's own scrollbar, where there's a mouse: a slim red pill floating
// on the right, with a light outline so it reads on the film's dark, the
// pages' light and the footer's red alike. It stays out of the way at rest
// and fades in while the page scrolls or when the pointer nears the right
// edge; under the pointer it widens, it can be dragged, and a click on its
// track goes there. Touch screens keep their own overlay scrollbar, and
// without JavaScript the browser's scrollbar stays (the class that hides it
// is set here).
import { jumpToY, scrollToY } from "./scroll.js";

const mouse = matchMedia("(hover: hover) and (pointer: fine)");
const EDGE = 28; // px from the right edge that wake it
const REST = 1100; // ms after the last scroll before it fades
const MIN = 40; // the thumb's shortest length

export function startScrollbar() {
  if (!mouse.matches) return;
  const root = document.documentElement;
  const bar = document.createElement("div");
  bar.className = "sb";
  bar.setAttribute("aria-hidden", "true");
  const thumb = document.createElement("div");
  thumb.className = "sb-thumb";
  bar.append(thumb);
  document.body.append(bar);
  root.classList.add("custom-sb");

  let page = 0; // the document's height
  let view = 0; // the window's
  let track = 0; // the bar's
  let length = 0; // the thumb's
  let near = false;
  let drag = null;
  let timer = 0;

  const travel = () => Math.max(1, track - length);
  const most = () => Math.max(1, page - view);
  const place = () => {
    const y = (Math.min(scrollY, most()) / most()) * travel();
    thumb.style.transform = `translateY(${y.toFixed(1)}px)`;
  };
  const measure = () => {
    page = root.scrollHeight;
    view = innerHeight;
    track = bar.clientHeight;
    length = Math.max(MIN, (track * view) / Math.max(page, 1));
    thumb.style.height = `${length.toFixed(1)}px`;
    bar.classList.toggle("none", page <= view + 1);
    place();
  };
  const show = () => {
    bar.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!near && !drag) bar.classList.remove("on");
    }, REST);
  };

  addEventListener(
    "scroll",
    () => {
      place();
      show();
    },
    { passive: true },
  );
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.body);
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const close = innerWidth - e.clientX < EDGE;
      if (close === near) return;
      near = close;
      show();
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    near = false;
    show();
  });

  // Dragging the thumb moves the page with it, at once.
  thumb.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    thumb.setPointerCapture(e.pointerId);
    drag = { y: e.clientY, from: scrollY };
    bar.classList.add("drag");
    root.classList.add("sb-dragging");
  });
  thumb.addEventListener("pointermove", (e) => {
    if (!drag) return;
    jumpToY(drag.from + ((e.clientY - drag.y) / travel()) * most());
  });
  const letGo = () => {
    if (!drag) return;
    drag = null;
    bar.classList.remove("drag");
    root.classList.remove("sb-dragging");
    show();
  };
  thumb.addEventListener("pointerup", letGo);
  thumb.addEventListener("pointercancel", letGo);
  // A click on the track goes there, gliding.
  bar.addEventListener("pointerdown", (e) => {
    if (e.target !== bar || e.button !== 0) return;
    const top = bar.getBoundingClientRect().top;
    const at = (e.clientY - top - length / 2) / travel();
    scrollToY(Math.min(1, Math.max(0, at)) * most());
  });

  measure();
}
