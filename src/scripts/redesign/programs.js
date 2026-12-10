// 07 Programs. On a desktop the cards become tabs, and the panel under them
// shows the chosen program; its poster's path fills to the program's stage
// when shown. On a phone there are no tabs: the four complete programs are
// one row to swipe (CSS), and the pager above it follows the swipe and
// jumps to a program. Turning the phone or resizing switches between them.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width: 760px)");

let select = () => {};

/** Show a program's panel ("pre-university", …), as if its card was picked. */
export const showProgram = (slug, options) => select(slug, options);

export function startPrograms() {
  const list = document.querySelector("#programs .cards");
  if (!list) return;
  const tabs = [...list.querySelectorAll(".card")];
  const box = document.querySelector("#programs .panels");
  const panels = [...box.querySelectorAll("[data-panel]")];
  const pager = [...document.querySelectorAll("#programs .prog-pager a")];
  let seen = false;
  let chosen = tabs[0].dataset.program;

  const draw = (panel) => {
    const poster = panel.querySelector(".prog-poster");
    poster.classList.remove("in");
    if (reduced.matches) return poster.classList.add("in");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => poster.classList.add("in")),
    );
  };

  // ---- A desktop: tabs.
  const pick = (slug, { focus = false } = {}) => {
    chosen = slug;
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
  const asTabs = () => {
    // The panels stack in one place (CSS), sized by the largest.
    box.classList.add("is-tabs");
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
    select = pick;
    pick(chosen);
  };

  // ---- A phone: one row to swipe, and the pager.
  const goTo = (slug, { smooth = true } = {}) => {
    const panel = panels.find((p) => p.dataset.panel === slug);
    if (!panel) return;
    chosen = slug;
    box.scrollTo({
      left: panel.offsetLeft - parseFloat(getComputedStyle(box).paddingLeft),
      behavior: smooth && !reduced.matches ? "smooth" : "auto",
    });
  };
  const mark = (slug) =>
    pager.forEach((a) =>
      a.setAttribute("aria-current", String(a.dataset.go === slug)),
    );
  const asRow = () => {
    box.classList.remove("is-tabs");
    list.removeAttribute("role");
    tabs.forEach((tab) => {
      tab.removeAttribute("role");
      tab.removeAttribute("aria-selected");
    });
    panels.forEach((panel) => {
      panel.hidden = false;
      panel.removeAttribute("role");
      panel.removeAttribute("aria-labelledby");
      panel.querySelector(".prog-poster").classList.add("in");
    });
    select = (slug) => {
      goTo(slug);
      mark(slug);
    };
    mark(chosen);
    goTo(chosen, { smooth: false });
  };

  pager.forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      select(a.dataset.go);
    }),
  );
  // The pager follows the swipe: the program most in view is the current.
  if ("IntersectionObserver" in window) {
    const inView = new IntersectionObserver(
      (entries) => {
        if (!phone.matches) return;
        const best = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!best) return;
        chosen = best.target.dataset.panel;
        mark(chosen);
      },
      { root: box, threshold: [0.55, 0.8] },
    );
    panels.forEach((p) => inView.observe(p));
  }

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

  const apply = () => (phone.matches ? asRow() : asTabs());
  apply();
  phone.addEventListener("change", apply);

  const first = () => panels.find((p) => !p.hidden);
  if (!("IntersectionObserver" in window)) {
    seen = true;
    if (!phone.matches) draw(first());
    return;
  }
  const watch = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen = true;
      if (!phone.matches) draw(first());
      watch.disconnect();
    },
    { threshold: 0.25 },
  );
  watch.observe(box);
}
