// The parts every page shares: the header's phone menu (Header.astro) and
// the footer's year (Footer.astro).

/** The menu behind the toggle, below 1024px: a full screen of links. While
 *  it's open the page behind stays still, Tab stays inside it, and Escape,
 *  the toggle or any link closes it. */
export function startHeader() {
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("menu-toggle");
  const root = document.documentElement;
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  const setOpen = (open, { returnFocus = false } = {}) => {
    nav.classList.toggle("open", open);
    root.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Menu");
    if (open) nav.querySelector("a")?.focus({ preventScroll: true });
    else if (returnFocus) toggle.focus({ preventScroll: true });
  };

  toggle.addEventListener("click", () => setOpen(!isOpen()));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      setOpen(false, { returnFocus: true });
      return;
    }
    if (event.key !== "Tab") return;
    // Keep focus between the toggle and the menu's links.
    const stops = [toggle, ...nav.querySelectorAll("a")];
    const at = stops.indexOf(document.activeElement);
    let next = at + (event.shiftKey ? -1 : 1);
    if (next < 0) next = stops.length - 1;
    if (next >= stops.length) next = 0;
    event.preventDefault();
    stops[next].focus();
  });
  // Back to a wide screen with the menu open: close it.
  matchMedia("(min-width: 1024px)").addEventListener("change", (event) => {
    if (event.matches && isOpen()) setOpen(false);
  });
}

/** The light/dark switch in the header. Dark is the default; a choice is
 *  kept in localStorage, and Head.astro applies it before the page paints. */
export function startTheme() {
  const toggle = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const meta = document.getElementById("theme-color");
  const show = () => {
    const light = root.getAttribute("data-theme") === "light";
    toggle.setAttribute("aria-pressed", String(light));
    toggle.setAttribute("aria-label", light ? "Dark mode" : "Light mode");
    meta?.setAttribute("content", light ? "#e3ecef" : "#08151e");
  };
  toggle.addEventListener("click", () => {
    const light = root.getAttribute("data-theme") !== "light";
    if (light) root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    try {
      localStorage.setItem("chronos-theme", light ? "light" : "dark");
    } catch {
      // Private browsing: the choice lasts for this page only.
    }
    show();
  });
  show();
}

/** The build writes the year; this keeps it right between deploys. */
export function keepYearCurrent() {
  document.getElementById("year").textContent = String(
    new Date().getFullYear(),
  );
}
