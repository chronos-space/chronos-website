// Motion shared by the lab pages (src/components/lab/LabPage.astro):
// content blocks marked data-reveal fade in as they come into view. They stay
// still when the visitor prefers reduced motion, and everything is readable
// without it.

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
}
