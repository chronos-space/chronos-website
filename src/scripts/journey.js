// Starts the homepage journey (src/components/journey/Journey.astro): a film
// of pre-rendered frames that scrolling plays (journey-film.js). The chapters
// and a still for each are in the page itself, so the story reads before any
// of this loads, and without it. Only the frames for this screen's shape are
// fetched: wide ones for landscape, tall ones for a phone held upright.
import { JourneyFilm } from "./journey-film.js";

const sources = (aspect) =>
  (aspect === "tall"
    ? import("./journey-frames-tall.js")
    : import("./journey-frames-wide.js")
  ).then((module) => module.default);

export function startJourney() {
  const root = document.querySelector(".chronos-journey");
  if (root) new JourneyFilm(root, sources);
}
