// The site under test: where its built files are and how routes are addressed.
// Tests import this instead of hard-coding URLs, so they keep working while
// the site moves from hash routes (#programs/01) to real pages.

/** Folder that holds the site, ready to serve. */
export const SITE_DIR = "chronos-website";

/** "hash" (`/#programs`) or "path" (`/programs/`). */
export const ROUTING = "hash";

/** Every page. `hash` is the old address, `path` the new one. */
export const ROUTES = [
  { name: "home", hash: "home", path: "/" },
  { name: "programs", hash: "programs", path: "/programs/" },
  {
    name: "program-01",
    hash: "programs/01",
    path: "/programs/pre-university/",
    rover: true,
  },
  {
    name: "program-02",
    hash: "programs/02",
    path: "/programs/applied-skills/",
  },
  { name: "program-03", hash: "programs/03", path: "/programs/incubation/" },
  {
    name: "program-04",
    hash: "programs/04",
    path: "/programs/enterprise-support/",
  },
  { name: "program-05", hash: "programs/05", path: "/programs/consulting/" },
  { name: "projects", hash: "projects", path: "/projects/" },
  {
    name: "sign-language",
    hash: "projects/sign-language",
    path: "/projects/sign-language/",
  },
  { name: "space", hash: "space", path: "/space/" },
  { name: "services", hash: "services", path: "/services/" },
  { name: "about", hash: "about", path: "/about/" },
  { name: "contact", hash: "contact", path: "/contact/" },
];

export const route = (name) => {
  const found = ROUTES.find((r) => r.name === name);
  if (!found) throw new Error(`Unknown route: ${name}`);
  return found;
};

/** The URL path of a page, for the given routing style. */
export const urlFor = (name, routing = ROUTING) =>
  routing === "hash" ? `/#${route(name).hash}` : route(name).path;

/** The href that links to a page, as it appears in the markup. */
export const hrefFor = (name, routing = ROUTING) =>
  routing === "hash" ? `#${route(name).hash}` : route(name).path;
