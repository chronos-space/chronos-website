// The redesigned homepage (feature/redesign): what it shows, built from the
// site's own content (programs.js, journey.js, people.js, equipment.js). The
// few things that are new to the redesign are here: which render stands for
// each program, the three labelled parts of each render and the lines of the
// ticker.
import { CONFIDENTIAL, TERMS, WHERE } from "./engineering.js";
import { equipment } from "./equipment.js";
import {
  COLOURS,
  DELIVERY,
  DESIGN,
  FILES,
  MATERIALS,
  PRINTERS,
  STEPS,
  TIME,
  USES,
} from "./printing.js";
import { services } from "./services.js";
import { chapters } from "./journey.js";
import { people, personalSites } from "./people.js";
import { enterpriseProcess, programs } from "./programs.js";
import { programPage, url } from "./routes.js";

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

/**
 * The film's five chapters, in the words the live site uses. A title ends
 * without a full stop; a question keeps its mark.
 */
export const FILM = chapters.map((c, i) => ({
  n: `0${i + 1}`,
  name: c.name,
  title: sentenceCase(c.title).replace(/\.$/, ""),
  copy: c.copy,
  alt: c.alt,
}));

/**
 * The render that stands for each program, the topic its button picks, and
 * a page of its own to link to besides the program's (`also`: a route name
 * and its words).
 */
const PROGRAM_EXTRA = {
  "pre-university": {
    exhibit: "rover",
    topic: "Academic programs",
    team: "No more than three",
  },
  "applied-skills": { exhibit: "network", topic: "Academic programs" },
  "product-development": {
    exhibit: "glove",
    topic: "Product development",
    also: ["final-year-projects", "Final-year projects"],
  },
  consulting: { exhibit: "workspace", topic: "Business / technical services" },
};

/**
 * What each exhibit shows, for a screen reader, where it stands on its own
 * (Exhibit.astro): the words the old pages gave them.
 * @type {Record<string, string>}
 */
export const EXHIBIT_LABELS = {
  rover: "Chronos educational rover",
  network:
    "A map of engineering and computing fields: computer science, cybersecurity, networks, software engineering, AI and data, electronics, mechanical design, architecture, robotics, and product development.",
  glove:
    "Rendering of the Sign Language glove, which translates Lebanese Sign Language: five articulated fingers with flex sensors, routed wiring, and electronics at the wrist.",
  workspace:
    "Digital engineering concept: a physical display showing independent business software development beside a working twin-rail lead-screw positioning assembly.",
  circuit:
    "A controller board on brass standoffs: a processor under a finned heatsink, capacitors, connectors and status lights.",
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
    also: extra.also ? { href: url(extra.also[0]), text: extra.also[1] } : null,
    signup: p.signup ?? null,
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

/**
 * 06 The lab, as a reel: each service (services.js), the render that stands
 * for it ("print" is the Chronos gear being printed, drawn in CSS), the
 * equipment it uses (equipment.js, by name) and its rail label. A count at
 * the start of an item ("7 soldering stations") becomes the panel's big
 * number.
 * @type {Record<string, { exhibit: string, short: string, kit: string[] }>}
 */
const SERVICE_EXTRA = {
  "Software development": {
    exhibit: "workspace",
    short: "Software",
    kit: ["Design & programming"],
  },
  "Mechanical design": {
    exhibit: "rover",
    short: "Mechanical",
    kit: ["Hand tools & mechanical assembly"],
  },
  "Electronics & robotics": {
    exhibit: "circuit",
    short: "Electronics",
    kit: [
      "7 soldering stations",
      "Electronics tools & components",
      "Educational rovers",
    ],
  },
  "3D printing": {
    exhibit: "print",
    short: "3D printing",
    kit: ["3 Bambu Lab A1 Combo 3D printers"],
  },
  "Custom engineering": { exhibit: "network", short: "Custom", kit: [] },
  "Product development support": {
    exhibit: "glove",
    short: "Products",
    kit: [],
  },
};

const equipmentNames = new Set(equipment.map(([, item]) => item));

/** The six services, as the reel's panels show them. */
export const LAB = services.map(([name, note], i) => {
  const extra = SERVICE_EXTRA[name];
  if (!extra) throw new Error(`No render for the service "${name}"`);
  for (const item of extra.kit)
    if (!equipmentNames.has(item))
      throw new Error(`"${item}" isn't in equipment.js`);
  const counted = extra.kit
    .map((item) => item.match(/^(\d+)\s+(.+)$/))
    .find(Boolean);
  return {
    n: String(i + 1).padStart(2, "0"),
    name,
    note,
    ...extra,
    // Its place on the Services page (/services/#electronics-robotics), with
    // all its details, where its panel leads.
    id: slugOf(name),
    href: `${url("services")}#${slugOf(name)}`,
    stat: counted ? [counted[1], counted[2]] : null,
  };
});

/**
 * Each person's public profiles on the People section, once they agree to be
 * linked: { github, linkedin } by name. A person's own site and the profiles
 * in personalSites (people.js) are shown too.
 * @type {Record<string, { github?: string, linkedin?: string }>}
 */
const PROFILES = {};

/** "Mohammad El Hajj Hassan" → "mohammad-el-hajj-hassan", a portrait's file name. */
/**
 * @typedef {{ label: string, chips?: string[], rows?: string[][],
 *   kit?: string[] }} Group
 * @typedef {{ title: string[], lead: string, groups: Group[],
 *   facts: string[][], steps: string[][], cta: string }} Details
 */

/**
 * A service's details on the Services page (ServiceTiles.astro), all in one
 * layout: a title, what it is, lists (Group), facts, steps and a way to
 * start. 3D printing has its own (printing.js); the others show the terms
 * every engineering job shares (engineering.js) until they have theirs.
 * @type {Record<string, Details>}
 */
const SERVICE_DETAILS = {
  "3d-printing": {
    title: ["3D printing in", "Beirut"],
    lead: `Prototypes, replacement parts, enclosures and models, for individuals, students, businesses and institutions: a first prototype, parts for a university or final-year project, a replacement for a broken or hard-to-find part, an enclosure for electronics, or a model. ${DESIGN}.`,
    groups: [
      { label: "What we print", chips: USES.map(([name]) => name) },
      {
        label: "Materials",
        rows: MATERIALS.map(([m, use]) => [m, `${use}.`]),
      },
    ],
    facts: [
      ["Materials", MATERIALS.map(([m]) => m).join(", ")],
      ["Colours", COLOURS],
      ["Files", FILES.join(", ")],
      ["Printers", PRINTERS],
      ["Your parts", DELIVERY],
      ["Time", TIME],
    ],
    steps: STEPS,
    cta: "Send a file",
  },
};

/** What every engineering job shares, for a service without its own facts. */
const SHARED_TERMS = [
  ["Each job", TERMS],
  ["Where", WHERE],
  ["Confidentiality", CONFIDENTIAL],
];

/**
 * The six services with their details, for the Services page's tiles.
 * @type {(typeof LAB[number] & Omit<Details, "steps"> & { steps: { step: string,
 *   what: string, n: string }[] })[]}
 */
export const SERVICES_IN_FULL = LAB.map((s) => {
  /** @type {Details} */
  const details = SERVICE_DETAILS[s.id] ?? {
    title: [s.name],
    lead: s.note,
    groups: [],
    facts: SHARED_TERMS,
    steps: [],
    cta: "Start with a brief",
  };
  return {
    ...s,
    ...details,
    groups: s.kit.length
      ? [...details.groups, { label: "In the lab", kit: s.kit }]
      : details.groups,
    steps: details.steps.map(([step, what], i) => ({
      step,
      what,
      n: String(i + 1).padStart(2, "0"),
    })),
  };
});

export function slugOf(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * The team, as the People section shows it: name, the first sentence of their
 * bio, the initials its placeholder print uses until their portrait arrives,
 * and their links (own site, LinkedIn, GitHub) where there are any.
 */
/**
 * Whether a profile URL is on a site (or one of its subdomains), by its host,
 * not by where the name appears in the URL.
 * @param {string} site e.g. "linkedin.com"
 */
const onSite = (site) => (/** @type {string} */ url) => {
  const host = URL.canParse(url) ? new URL(url).hostname : "";
  return host === site || host.endsWith(`.${site}`);
};

export const TEAM = people.map(([name, role, bio]) => {
  const site = personalSites[name];
  const given = PROFILES[name] ?? {};
  const linkedin =
    given.linkedin ?? site?.profiles.find(onSite("linkedin.com"));
  const github = given.github ?? site?.profiles.find(onSite("github.com"));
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

/**
 * The homepage section each of the other pages belongs to, by its route's
 * navigation item (routes.js): where its back link and the navbar lead.
 */
const SECTION_BY_NAV = {
  programs: { id: "programs", label: "Programs" },
  projects: { id: "products", label: "Products" },
  services: { id: "lab", label: "What we build" },
  space: { id: "lab", label: "What we build" },
  about: { id: "people", label: "People" },
  contact: { id: "contact", label: "Contact" },
};

/** A page's homepage section: { id, label }; the top of the homepage if none. */
export const sectionOf = (route) =>
  SECTION_BY_NAV[route?.nav] ?? { id: "film", label: "Home" };
