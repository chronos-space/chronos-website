// Chronos's projects, as structured data and llms.txt describe them. The
// pages say the same in their own words (projects/index.astro,
// projects/sign-language.astro); a test checks each project's summary is on
// its page. Only what the owners confirmed (2026-12-09): no names on the
// team, no results or figures until they are published.
export const PROJECTS = [
  {
    // The page that tells it (routes.js).
    route: "sign-language",
    name: "Sign Language Project",
    // Word for word as the project's page opens.
    summary:
      "A glove that translates Lebanese Sign Language. The Chronos team started it in mid-2026, and it is now a working prototype.",
    // What it is about, for search engines: the language it translates.
    about: "Lebanese Sign Language",
    // projectOrigins in programs.js: Chronos started it.
    origin: "chronos",
    started: "2026",
    status: "Working prototype",
    // As the pages describe the glove (its exhibit: flex sensors along the
    // fingers, electronics at the wrist).
    keywords: ["sign language glove", "Lebanese Sign Language", "flex sensors"],
  },
];
