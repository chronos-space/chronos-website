// The redesigned homepage's navbar and page-wide behaviours: smooth
// scrolling (scroll.js) and its own scrollbar (scrollbar.js), the light/dark
// switch, the menu on small screens, the current section in the navbar, the
// section labels' rules drawing in, the lock-on cursor, and buttons that pick
// the contact form's topic on the way to it.
import { jumpToY, startSmoothScroll } from "./scroll.js";

const THEME_KEY = "chronos-theme";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function startTheme() {
  const root = document.documentElement;
  // The navbar's switch, and the menu's (on a phone the navbar has none).
  const buttons = [...document.querySelectorAll("#mode, [data-mode]")];
  const show = () => {
    const dark = root.dataset.theme === "dark";
    const label = dark ? "Light mode" : "Dark mode";
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(dark));
      const text = button.querySelector("span");
      if (text) text.textContent = label;
      else button.setAttribute("aria-label", label);
    }
  };
  const flip = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, root.dataset.theme);
    } catch {
      // Storage can be off; the switch still works for this visit.
    }
    show();
  };
  buttons.forEach((button) => button.addEventListener("click", flip));
  show();
}

// The menu on smaller screens: it slides in under the navbar with its links
// one after another, the burger turns into a cross, and the page under it
// stays put; closing plays it back. With reduced motion it simply shows.
function startMenu() {
  const button = document.getElementById("menu-btn");
  const sheet = document.getElementById("sheet-menu");
  const root = document.documentElement;
  let timer = 0;
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  const set = (open) => {
    clearTimeout(timer);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close the menu" : "Menu");
    root.classList.toggle("menu-open", open);
    if (open) {
      sheet.hidden = false;
      // Shown first, then opened, so the transition runs.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => sheet.classList.add("open")),
      );
    } else {
      sheet.classList.remove("open");
      timer = setTimeout(
        () => (sheet.hidden = true),
        reduced.matches ? 0 : 320,
      );
    }
  };
  button.addEventListener("click", () => set(!isOpen()));
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("a")) set(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      set(false);
      button.focus();
    }
  });
}

/** Marks the navbar link of the section on screen (aria-current). */
function startSpy() {
  // Only on the homepage: elsewhere the navbar's links lead back to it, and
  // the page marks its own section.
  const links = [...document.querySelectorAll(".bar-nav a")].filter(
    (a) => a.pathname === location.pathname,
  );
  if (!links.length) return;
  const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  const spy = () => {
    const line = innerHeight * 0.35;
    let current = null;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top <= line) current = i;
    });
    links.forEach((a, i) =>
      a.setAttribute("aria-current", i === current ? "true" : "false"),
    );
  };
  addEventListener("scroll", spy, { passive: true });
  spy();
}

/** Each section label's rule draws in once, as it comes into view. */
function startSlates() {
  const slates = document.querySelectorAll(".slate");
  if (reduced.matches || !("IntersectionObserver" in window)) {
    slates.forEach((s) => s.classList.add("in"));
    return;
  }
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        seen.unobserve(e.target);
      }),
    { threshold: 0.2 },
  );
  slates.forEach((s) => seen.observe(s));
}

/**
 * The lock-on cursor (from ramikronbi.com): on a mouse, brackets close on
 * whatever can be clicked and a tag names what it does.
 */
function startLock() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const lock = document.createElement("div");
  lock.className = "lock";
  lock.setAttribute("aria-hidden", "true");
  lock.innerHTML = "<i></i><i></i><i></i><i></i><span></span>";
  document.body.append(lock);
  const tag = lock.querySelector("span");
  let frame = 0;
  let point = { x: 0, y: 0 };
  const name = (el) =>
    el.dataset.lock ||
    (el.matches("a[href^='mailto:']")
      ? "Email"
      : el.matches("a[href^='http']")
        ? "Visit"
        : el.matches("a[href^='#']")
          ? "Go"
          : "Open");
  const place = () => {
    frame = 0;
    const el = document
      .elementFromPoint(point.x, point.y)
      ?.closest("a, button, select, input, textarea, [data-lock]");
    if (el) {
      const r = el.getBoundingClientRect();
      lock.style.width = `${r.width + 12}px`;
      lock.style.height = `${r.height + 12}px`;
      lock.style.transform = `translate(${r.left - 6}px, ${r.top - 6}px)`;
      tag.textContent = name(el);
      lock.classList.add("target");
    } else {
      lock.style.width = "26px";
      lock.style.height = "26px";
      lock.style.transform = `translate(${point.x - 13}px, ${point.y - 13}px)`;
      lock.classList.remove("target");
    }
  };
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      point = { x: e.clientX, y: e.clientY };
      lock.classList.add("on");
      ask();
    },
    { passive: true },
  );
  addEventListener("scroll", ask, { passive: true });
  document.addEventListener("pointerleave", () => lock.classList.remove("on"));
}

/**
 * Coming back to the homepage from another page (the browser's back, or a
 * page's back link), the visitor lands where they were, not at the top
 * (every page starts at the top otherwise: scrollRestoration is manual).
 */
function startReturn() {
  if (location.pathname !== "/") return;
  const KEY = "chronos-home-y";
  addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(KEY, String(Math.round(scrollY)));
    } catch {
      // Storage can be off; the page then starts at the top.
    }
  });
  const nav = performance.getEntriesByType("navigation")[0];
  if (nav?.type !== "back_forward") return;
  let y = 0;
  try {
    y = Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return;
  }
  if (y > 0) requestAnimationFrame(() => jumpToY(y));
}

export function startChrome() {
  startSmoothScroll();
  startReturn();
  startTheme();
  startMenu();
  startSpy();
  startSlates();
  startLock();
  // The site's own scrollbar, only where there's a mouse, loaded after the
  // page is up (it isn't needed for the first paint).
  if (matchMedia("(hover: hover) and (pointer: fine)").matches)
    import("./scrollbar.js").then((m) => m.startScrollbar());
}

/** Any [data-topic] link picks that topic in the contact form. */
export function startTopics() {
  const select = document.getElementById("topic");
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-topic]");
    if (link) select.value = link.dataset.topic;
  });
}
