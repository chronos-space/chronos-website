// The Programs exhibition (src/pages/programs/index.astro). On a large screen
// with motion allowed, scrolling slides the four program scenes past a sticky
// stage, and the numbered buttons (or the arrow, Home and End keys on them)
// scroll to a scene. Elsewhere the scenes are ordinary sections. Each scene's
// exhibit is a pre-rendered film (exhibit-film.js) that loads after the page
// and plays as its scene scrolls past.

export function startProgramsExplorer() {
  const sequence = document.querySelector(".pe-sequence");
  if (!sequence) return;
  const stage = sequence.querySelector(".pe-stage"),
    panels = [...sequence.querySelectorAll(".pe-scene")],
    buttons = [...sequence.querySelectorAll("[data-program-go]")];
  const last = panels.length - 1;
  sequence.style.setProperty("--pe-travel", String(1 + last * 0.85));
  const desktop = matchMedia(
    "(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)",
  );
  // Each exhibit follows the distance between its scene and the active one.
  let exhibits = [];
  let frame = 0,
    active = 0;
  const header = () =>
    document.querySelector(".header").getBoundingClientRect().height;
  const step = () => Math.max(1, (innerHeight - header()) * 0.85);
  const top = () => scrollY + sequence.getBoundingClientRect().top - header();
  function update() {
    frame = 0;
    const cinematic = desktop.matches;
    const progress = cinematic
      ? Math.max(0, Math.min(last, (scrollY - top()) / step()))
      : Math.max(
          0,
          panels.findLastIndex(
            (p) =>
              p.getBoundingClientRect().top <= header() + innerHeight * 0.4,
          ),
        );
    active = Math.round(progress);
    // Each exhibit's film follows how far its scene is from the one in view.
    exhibits.forEach((exhibit, i) =>
      exhibit.setProgress(cinematic ? i - progress : 0, cinematic),
    );
    panels.forEach((panel, i) => {
      const distance = i - progress,
        visible = !cinematic || Math.abs(distance) < 1;
      panel.inert = cinematic && i !== active;
      panel.setAttribute("aria-hidden", String(cinematic && i !== active));
      panel.style.setProperty("--pe-x", `${distance * 8}%`);
      panel.style.setProperty("--pe-y", `${Math.abs(distance) * 5}%`);
      panel.style.setProperty(
        "--pe-scale",
        String(1 - Math.min(1, Math.abs(distance)) * 0.08),
      );
      panel.style.setProperty(
        "--pe-copy-y",
        cinematic ? `${distance * 48}px` : "0px",
      );
      panel.style.setProperty(
        "--pe-copy-opacity",
        cinematic ? String(Math.max(0, 1 - Math.abs(distance) * 2)) : "1",
      );
      panel.style.opacity = cinematic
        ? String(Math.max(0, 1 - Math.abs(distance)))
        : "1";
      panel.style.visibility = visible ? "visible" : "hidden";
    });
    buttons.forEach((button, i) => {
      if (i === active) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    stage.style.setProperty(
      "--pe-progress",
      String(progress / Math.max(1, last)),
    );
  }
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  function go(index) {
    const y = desktop.matches
      ? top() + index * step()
      : scrollY +
        panels[index].getBoundingClientRect().top -
        header() -
        sequence.querySelector(".pe-navigation").offsetHeight -
        24;
    window.scrollTo({
      top: y,
      behavior: desktop.matches ? "smooth" : "instant",
    });
  }
  sequence.addEventListener("click", (e) => {
    const button = e.target.closest("[data-program-go]");
    if (button) go(buttons.indexOf(button));
  });
  sequence.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const index = buttons.indexOf(e.target);
    if (index < 0) return;
    let next;
    if (e.key === "ArrowRight" || e.key === "ArrowDown")
      next = Math.min(last, index + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = Math.max(0, index - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    buttons[next].focus({ preventScroll: true });
    go(next);
  });
  const configure = () => {
    sequence.classList.toggle("pe-cinematic", desktop.matches);
    update();
  };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", configure);
  desktop.addEventListener("change", configure);
  configure();

  Promise.all([
    import("./exhibit-film.js"),
    import("./exhibit-frames.js"),
  ]).then(
    ([{ ExhibitFilm }, { films }]) => {
      exhibits = Object.keys(films)
        .filter((kind) => sequence.querySelector(`.pe-${kind}`))
        .map(
          (kind) =>
            new ExhibitFilm(
              sequence.querySelector(`.pe-${kind}`),
              kind,
              films[kind],
            ),
        );
      update();
    },
    (error) => console.error("Unable to load the program exhibits:", error),
  );
}
