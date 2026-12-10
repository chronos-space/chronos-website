// 07 Programs: the cards become tabs, and the panel under them shows the
// chosen program. Its poster's path fills to the program's stage when shown.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

let select = () => {};

/** Show a program's panel ("pre-university", …), as if its card was picked. */
export const showProgram = (slug, options) => select(slug, options);

export function startPrograms() {
  const list = document.querySelector("#programs .cards");
  if (!list) return;
  const tabs = [...list.querySelectorAll(".card")];
  const panels = [...document.querySelectorAll("#programs [data-panel]")];
  let seen = false;

  // The panels stack in one place (CSS), sized by the largest.
  document.querySelector("#programs .panels").classList.add("is-tabs");
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Programs");
  tabs.forEach((tab) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", `program-${tab.dataset.program}`);
  });
  panels.forEach((panel) => {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `tab-${panel.dataset.panel}`);
  });

  const draw = (panel) => {
    const poster = panel.querySelector(".prog-poster");
    poster.classList.remove("in");
    if (reduced.matches) return poster.classList.add("in");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => poster.classList.add("in")),
    );
  };

  select = (slug, { focus = false } = {}) => {
    tabs.forEach((tab) => {
      const on = tab.dataset.program === slug;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== slug;
      if (!panel.hidden && seen) draw(panel);
    });
  };

  list.addEventListener("click", (e) => {
    const tab = e.target.closest(".card");
    if (!tab) return;
    e.preventDefault();
    select(tab.dataset.program);
  });
  list.addEventListener("keydown", (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const to = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length].dataset.program, {
      focus: true,
    });
  });

  select(tabs[0].dataset.program);
  const first = () => panels.find((p) => !p.hidden);
  if (!("IntersectionObserver" in window)) {
    seen = true;
    draw(first());
    return;
  }
  const watch = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen = true;
      draw(first());
      watch.disconnect();
    },
    { threshold: 0.25 },
  );
  watch.observe(list);
}
