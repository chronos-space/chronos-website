// 07 Programs: the four cards become tabs, and the panel under them shows the
// chosen program. Its render's leaders draw in when it's shown. Anything with
// data-program (the footer, the film's contact sheet) picks a program too.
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
    const plate = panel.querySelector(".plate");
    plate.classList.remove("in");
    if (reduced.matches) return plate.classList.add("in");
    plate.querySelectorAll(".leader").forEach((l, i) => {
      l.style.transitionDelay = `${i * 0.35}s`;
    });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => plate.classList.add("in")),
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
  // The footer's program links and the contact sheet's program frames
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-program]:not(.card)");
    if (link) select(link.dataset.program);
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
