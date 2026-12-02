export function initSiteInteractions(root, notify, getScenes) {
  const removers = [],
    listen = (el, name, fn, options) => {
      el.addEventListener(name, fn, options);
      removers.push(() => el.removeEventListener(name, fn, options));
    };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  root.querySelectorAll(".robot-btn").forEach((button) =>
    listen(button, "click", () => {
      const scene = getScenes().find((s) => s.kind === "robot");
      if (scene) scene.pose = button.dataset.pose;
      root.querySelectorAll(".robot-btn").forEach((b) => {
        b.classList.toggle("selected", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      });
    }),
  );
  root.querySelectorAll(".explode-btn").forEach((button) =>
    listen(button, "click", () => {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(active));
      button.innerHTML = `${active ? "Assemble components" : "Explode assembly"} <span>↗</span>`;
      const scene = getScenes().find((s) => s.kind === "drive");
      if (scene) scene.pose = active ? "explode" : "build";
    }),
  );
  root.querySelectorAll("[data-filter]").forEach((button) =>
    listen(button, "click", () => {
      root.querySelectorAll("[data-filter]").forEach((b) => {
        b.classList.toggle("selected", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      });
      root
        .querySelectorAll(".lab-equipment")
        .forEach(
          (card) =>
            (card.hidden =
              button.dataset.filter !== "All" &&
              card.dataset.cat !== button.dataset.filter),
        );
    }),
  );
  root.querySelectorAll("[data-jump]").forEach((link) =>
    listen(link, "click", (event) => {
      event.preventDefault();
      const target = root.querySelector(`#${link.dataset.jump}`);
      if (target)
        window.scrollTo({
          top:
            scrollY +
            target.getBoundingClientRect().top -
            (document.querySelector(".header")?.getBoundingClientRect()
              .height || 72) -
            20,
          behavior: motion.matches ? "instant" : "smooth",
        });
    }),
  );
  const preview = root.querySelector("#access-preview");
  if (preview)
    listen(preview, "click", () => {
      const result = root.querySelector("#access-result"),
        date = root.querySelector("#access-date").value;
      result.hidden = false;
      result.textContent = `${root.querySelector("#access-kind").value}${date ? " / preferred date: " + date : ""}: this is a preview only. No reservation has been made. Ask the team about access; live availability is not connected.`;
    });
  const form = root.querySelector("#contact-form");
  if (form)
    listen(form, "submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form),
        message = `Chronos inquiry\nName: ${data.get("name")}\nEmail: ${data.get("email")}\nTopic: ${data.get("topic")}\n\n${data.get("message")}`;
      try {
        await navigator.clipboard.writeText(message);
        notify("Inquiry copied. No message was sent.");
      } catch {
        notify("Clipboard unavailable. Please copy your inquiry manually.");
      }
    });
  // Default is readable. Only animate small content blocks when motion is allowed.
  let observer;
  const elements = [...root.querySelectorAll("[data-reveal]")];
  if (!motion.matches && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("lab-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.05, rootMargin: "0px 0px 20px 0px" },
    );
    elements.forEach((el) => {
      el.classList.add("lab-reveal-ready");
      observer.observe(el);
    });
  }
  listen(motion, "change", () => {
    if (motion.matches) {
      observer?.disconnect();
      elements.forEach((el) => el.classList.add("lab-visible"));
    }
  });
  // A small, scroll-linked offset in reserved media. No continuous render loop.
  let frame = 0;
  const media = [...root.querySelectorAll(".lab-media")];
  const updateDepth = () => {
    frame = 0;
    for (const element of media) {
      const r = element.getBoundingClientRect();
      if (r.bottom >= 0 && r.top <= innerHeight)
        element.style.setProperty(
          "--lab-media-drift",
          motion.matches
            ? "0px"
            : `${Math.max(-10, Math.min(10, (r.top + r.height / 2 - innerHeight / 2) * 0.025))}px`,
        );
    }
  };
  if (media.length) {
    listen(
      window,
      "scroll",
      () => {
        if (!motion.matches && !frame)
          frame = requestAnimationFrame(updateDepth);
      },
      { passive: true },
    );
    updateDepth();
  }
  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    removers.forEach((remove) => remove());
  };
}
