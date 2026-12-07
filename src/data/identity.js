// Who Chronos is, in the words used word for word everywhere: the site's
// titles, descriptions, structured data and llms.txt, and every profile
// (LinkedIn, X, GitHub, Google). Search engines and AI assistants recognise
// an organisation by the same name and description appearing in many places,
// so these are written once, here.
//
// To change them: edit this file, then run `npm run facts`, which copies them
// into docs/ENTITY-FACTS.md for the profiles (a test fails until it's run).
// The profiles outside the site are updated by hand; ENTITY-FACTS.md lists
// them.

/** The name, as written. Only the logo sets it in capitals. */
export const NAME = "Chronos";

/** Only for structured data, so a search for it still finds the site. */
export const ALTERNATE_NAME = "Chronos Lab";

/** LinkedIn tagline, X bio's first line (at most 120 characters). */
export const TAGLINE =
  "Engineering lab and startup incubator in Beirut. Accumulating time and effort into a productive society.";

/** Bios, directory summaries, the home page's description (at most 160). */
export const ONE_LINE =
  "Chronos is an engineering lab in Beirut that incubates Lebanese projects, startups and initiatives, accumulating time and effort into a productive society.";

/**
 * Google Business Profile, LinkedIn "About", Crunchbase, Kompass, llms.txt
 * (paragraphs; at most 750 characters in all, blank lines included).
 */
export const DESCRIPTION = [
  "Chronos is an engineering lab and startup incubator in Beirut, Lebanon, with a social purpose: accumulating time and effort into a productive society. Lebanon does not lack talent; it lacks institutions that let expertise compound instead of leaving.",
  "Chronos incubates Lebanese projects, startups and initiatives that solve real problems, starting with Lebanon's, and develops products made in Lebanon for local and export markets. It helps students build their projects, from the Pre-University Program for grades 11–12 to university projects, trains graduates in applied skills, and offers engineering, software and 3D printing services.",
  "The lab is a working environment for electronics, design, fabrication and assembly.",
];
