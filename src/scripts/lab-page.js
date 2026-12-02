// Motion shared by the lab pages (src/components/lab/LabPage.astro):
// content blocks marked data-reveal fade in as they come into view, and media
// placeholders drift a few pixels with the scroll. Both stay still when the
// visitor prefers reduced motion, and everything is readable without them.

export function startLabPage() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  let observer;
  const blocks = [...document.querySelectorAll("[data-reveal]")];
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
    blocks.forEach((el) => {
      el.classList.add("lab-reveal-ready");
      observer.observe(el);
    });
  }
  motion.addEventListener("change", () => {
    if (motion.matches) {
      observer?.disconnect();
      blocks.forEach((el) => el.classList.add("lab-visible"));
    }
  });

  // A small, scroll-linked offset in reserved media. No continuous render loop.
  let frame = 0;
  const media = [...document.querySelectorAll(".lab-media")];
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
    window.addEventListener(
      "scroll",
      () => {
        if (!motion.matches && !frame)
          frame = requestAnimationFrame(updateDepth);
      },
      { passive: true },
    );
    updateDepth();
  }
}
