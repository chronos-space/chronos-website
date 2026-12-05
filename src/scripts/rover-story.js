// RoverStory.astro: starts the scroll-driven rover story. three.js and the
// rover model load only on the page that has it.

/** Start the rover story, or show the transcript if it can't load. */
export function startRoverStory() {
  const story = document.querySelector(".rover-narrative");
  if (!story) return;
  import("../three/rover-experience.js").then(
    ({ ChronosRoverExperience }) => new ChronosRoverExperience(story),
    (error) => {
      // The same fallback the story uses when WebGL is missing.
      story.classList.remove("rover-is-loading");
      story.classList.add("rover-unavailable");
      story.querySelector(".story-fallback").hidden = false;
      story.style.height = "auto";
      console.error("Unable to load the rover story:", error);
    },
  );
}
