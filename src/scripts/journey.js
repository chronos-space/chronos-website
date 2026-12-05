// Starts the homepage journey (src/components/journey/Journey.astro). three.js
// and the journey's scene load after the page, so the chapters' text is
// readable at once. If they fail to load or start, the journey switches to its
// text-only layout and says so.
// The layout (animated, still or text only) is already set by then.
export function startJourney() {
  const root = document.querySelector(".chronos-journey");
  // Without WebGL 2 the journey is text only (Journey.astro decides).
  if (!root || root.classList.contains("journey-fallback")) return;
  const textOnly = (error) => {
    console.error("Unable to load the journey:", error);
    root.classList.remove("journey-enhanced", "journey-reduced");
    root.classList.add("journey-fallback");
    root.dataset.journeyReady = "fallback";
    const status = root.querySelector(".journey-loading");
    if (status) {
      status.hidden = false;
      status.textContent =
        "The 3D view couldn't load. Read the complete story below, or continue to Chronos.";
    }
  };
  import("../three/chronos-journey.js").then(({ ChronosJourney }) => {
    try {
      new ChronosJourney(root);
    } catch (error) {
      // Undo whatever the journey had set up before it stopped.
      root.journeyExperience?.dispose();
      textOnly(error);
    }
  }, textOnly);
}
