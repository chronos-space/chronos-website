// The redesigned homepage (feature/redesign): what it shows, built from the
// site's own content (programs.js, journey.js, people.js, equipment.js). The
// few things that are new to the redesign are here: which render stands for
// each program, the three labelled parts of each render, the nine frames of
// the film's contact sheet and the lines of the ticker.
import { equipment } from "./equipment.js";
import { chapters } from "./journey.js";
import { people, personalSites } from "./people.js";
import { enterpriseProcess, programs } from "./programs.js";
import { programPage } from "./routes.js";

/**
 * The homepage's own sections. Their # links stay on the page; the old
 * addresses of the same name (/#programs, /#contact) no longer redirect.
 */
export const HOME_SECTIONS = [
  "film",
  "story",
  "lab",
  "programs",
  "products",
  "people",
  "time",
  "contact",
];

/** "A COUNTRY THAT", "EXPORTS ITS", "FUTURE." → "A country that exports its future." */
export function sentenceCase(lines) {
  return lines
    .join(" ")
    .toLowerCase()
    .replace(
      /(^|[.?!]\s+)([a-z])/g,
      (_, before, letter) => before + letter.toUpperCase(),
    );
}

/** The film's five chapters, in the words the live site uses. */
export const FILM = chapters.map((c, i) => ({
  n: `0${i + 1}`,
  name: c.name,
  title: sentenceCase(c.title),
  copy: c.copy,
  alt: c.alt,
}));

/** The render that stands for each program, and the topic its button picks. */
const PROGRAM_EXTRA = {
  "pre-university": {
    exhibit: "rover",
    topic: "Academic programs",
    team: "No more than three",
  },
  "applied-skills": { exhibit: "network", topic: "Academic programs" },
  "product-development": { exhibit: "glove", topic: "Product development" },
  consulting: { exhibit: "workspace", topic: "Business / technical services" },
};

/** The four programs, as the cards and their labelled renders show them. */
export const PROGRAMS = programs.map((p) => {
  const extra = PROGRAM_EXTRA[p.slug];
  return {
    n: p.n,
    slug: p.slug,
    title: p.title,
    audience: p.aud,
    summary: p.summary,
    subjects: p.subjects,
    exhibit: extra.exhibit,
    topic: extra.topic,
    page: programPage(p.n).path,
    facts: [
      ["Duration", p.duration],
      ["Schedule", p.schedule],
      ...(extra.team ? [["Team", extra.team]] : []),
    ],
  };
});

/**
 * @typedef {object} Part
 * @property {string} word
 * @property {string} note
 * @property {number} ax
 * @property {number} ay
 * @property {"l" | "r"} side
 * @property {number} ly
 */

/**
 * Three parts of each render, named. Coordinates are in the render's own
 * pixels (1200 × 840): the anchor (ax, ay) on the object, the label's top
 * (ly) and its side of the picture.
 */
/** @type {Record<string, Part[]>} */
export const PARTS = {
  rover: [
    {
      word: "Sense",
      note: "Electronics & sensing",
      ax: 894,
      ay: 329,
      side: "r",
      ly: 130,
    },
    {
      word: "Decide",
      note: "Programming",
      ax: 480,
      ay: 352,
      side: "l",
      ly: 130,
    },
    {
      word: "Act",
      note: "Electrical systems & robotics",
      ax: 390,
      ay: 600,
      side: "l",
      ly: 690,
    },
  ],
  network: [
    {
      word: "Mechanical",
      note: "Mechanical engineering",
      ax: 320,
      ay: 215,
      side: "l",
      ly: 120,
    },
    {
      word: "Electrical",
      note: "Electrical engineering",
      ax: 850,
      ay: 420,
      side: "r",
      ly: 250,
    },
    { word: "Code", note: "Programming", ax: 620, ay: 540, side: "l", ly: 690 },
  ],
  glove: [
    {
      word: "Electronics",
      note: "Along the fingers",
      ax: 690,
      ay: 250,
      side: "r",
      ly: 130,
    },
    {
      word: "Design",
      note: "The product itself",
      ax: 470,
      ay: 520,
      side: "l",
      ly: 400,
    },
    {
      word: "Software",
      note: "The wrist module",
      ax: 620,
      ay: 760,
      side: "r",
      ly: 640,
    },
  ],
  workspace: [
    {
      word: "Software",
      note: "Software development",
      ax: 630,
      ay: 250,
      side: "r",
      ly: 130,
    },
    {
      word: "Robotics",
      note: "Electronics & robotics",
      ax: 350,
      ay: 660,
      side: "l",
      ly: 540,
    },
    {
      word: "Mechanics",
      note: "Mechanical design",
      ax: 640,
      ay: 690,
      side: "r",
      ly: 640,
    },
  ],
};

/**
 * The film's contact sheet: its five scenes with the four programs between
 * them. A scene frame goes back to its chapter; a program frame opens its
 * program. Frame 9 is the one circled.
 */
/**
 * @typedef {object} Frame
 * @property {string} word
 * @property {string} note
 * @property {number} [scene] a film frame's chapter (0–4)
 * @property {string} [program] a program frame's program
 * @property {string} [exhibit] the render a program frame shows
 * @property {string} [title] the program's name
 * @property {boolean} [pick] frame 9, the one circled
 */

/** @param {string} slug */
const program = (slug) => {
  const found = PROGRAMS.find((p) => p.slug === slug);
  if (!found) throw new Error(`No program ${slug}`);
  return found;
};
const scene = (i) => ({ scene: i, note: FILM[i].title });
const prog = (slug) => ({
  program: slug,
  exhibit: program(slug).exhibit,
  note: program(slug).summary,
  title: program(slug).title,
});
/** @type {Frame[]} */
export const FRAMES = [
  { word: "Leave", ...scene(0) },
  { word: "Consume", ...scene(1) },
  { word: "Commit", ...scene(2) },
  { word: "Learn", ...prog("pre-university") },
  { word: "Specialise", ...prog("applied-skills") },
  { word: "Prototype", ...prog("product-development") },
  { word: "Engineer", ...prog("consulting") },
  { word: "Produce", ...scene(3) },
  { word: "Stay", ...scene(4), pick: true },
];

/** From idea to company: the enterprise process, with a picture per step. */
export const PATH = [
  {
    word: "Research",
    note: `${enterpriseProcess[0]}, ${enterpriseProcess[1].toLowerCase()}`,
    still: "circuit",
  },
  { word: "Prototype", note: enterpriseProcess[2], still: "glove" },
  { word: "Assess", note: enterpriseProcess[3], still: "wide-3-production" },
  { word: "Found", note: enterpriseProcess[4], still: "wide-4-society" },
];

/** The lab's equipment, grouped as equipment.js lists it. */
export const KIT = equipment.map(([group, item]) => ({ group, item }));

/**
 * Each person's public profiles on the People section, once they agree to be
 * linked: { github, linkedin } by name. A person's own site and the profiles
 * in personalSites (people.js) are shown too.
 * @type {Record<string, { github?: string, linkedin?: string }>}
 */
const PROFILES = {};

/** "Mohammad El Hajj Hassan" → "mohammad-el-hajj-hassan", a portrait's file name. */
export const slugOf = (name) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The team, as the People section shows it: name, the first sentence of their
 * bio, the initials its placeholder print uses until their portrait arrives,
 * and their links (own site, LinkedIn, GitHub) where there are any.
 */
export const TEAM = people.map(([name, role, bio]) => {
  const site = personalSites[name];
  const given = PROFILES[name] ?? {};
  const linkedin =
    given.linkedin ?? site?.profiles.find((u) => u.includes("linkedin.com"));
  const github =
    given.github ?? site?.profiles.find((u) => u.includes("github.com"));
  return {
    name,
    slug: slugOf(name),
    line: bio.split(". ")[0].replace(/\.$/, ""),
    software: /software/i.test(role),
    initials: name
      .split(" ")
      .filter((w) => /^[A-Z]/.test(w))
      .map((w) => w[0])
      .slice(0, 2)
      .join(""),
    links: [
      ...(site ? [["Website", site.url]] : []),
      ...(linkedin ? [["LinkedIn", linkedin]] : []),
      ...(github ? [["GitHub", github]] : []),
    ],
  };
});

/** The red ticker under the film. */
export const TICKER = [
  "Pre-University Program for grades 11–12",
  "Applied Skills Training for students and graduates",
  "Bring your university project",
  "Engineering services for businesses",
  "In the lab now: Sign Language Project",
  "Made in Lebanon",
];
