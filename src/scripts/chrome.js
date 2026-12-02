// The parts every page shares: the header's menu and language button
// (Header.astro), the scroll progress bar (ScrollProgress.astro) and the
// footer's year (Footer.astro).
import { toast } from "./toast.js";

export function startHeader() {
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("menu-toggle");
  const closeMenu = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  document
    .getElementById("lang-switch")
    .addEventListener("click", () =>
      toast(
        "Full Arabic translation is planned. Original program content is available in the lab definition document.",
      ),
    );
}

export function startScrollProgress() {
  const bar = document.getElementById("progress");
  window.addEventListener(
    "scroll",
    () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? (100 * scrollY) / max : 0) + "%";
    },
    { passive: true },
  );
}

/** The build writes the year; this keeps it right between deploys. */
export function keepYearCurrent() {
  document.getElementById("year").textContent = String(
    new Date().getFullYear(),
  );
}
