// Starts the homepage journey (src/components/journey/Journey.astro). three.js
// and the journey's scene load after the page, so the chapters' text is
// readable at once. If they fail to load, the text stays as it is and says so.
// The layout (animated, still or text only) is already set by then.
export function startJourney() {
  const root = document.querySelector(".chronos-journey");
  // Without WebGL 2 the journey is text only (Journey.astro decides).
  if (!root || root.classList.contains("journey-fallback")) return;
  import("../three/chronos-journey.js").then(
    ({ ChronosJourney }) => new ChronosJourney(root),
    (error) => {
      console.error("Unable to load the journey:", error);
      const status = root.querySelector(".journey-loading");
      if (status)
        status.textContent =
          "The 3D view couldn't load. Read the complete story below, or continue to Chronos.";
    },
  );
}
