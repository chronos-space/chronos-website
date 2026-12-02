// Every page of the site: its URL, the navigation item it belongs to, and the
// old `#` address that redirects to it. The pages, the navigation, the
// redirects and every test read this list.
import { programs } from "./programs.js";

/** The program whose page is the scroll-driven rover story. */
export const ROVER_PROGRAM = "01";

const page = (name, path, extra = {}) => ({
  name,
  hash: name,
  path,
  nav: name,
  ...extra,
});

export const ROUTES = [
  page("home", "/"),
  page("programs", "/programs/"),
  ...programs.map((p) => ({
    name: `program-${p.n}`,
    hash: `programs/${p.n}`,
    path: `/programs/${p.slug}/`,
    nav: "programs",
    program: p.n,
    ...(p.n === ROVER_PROGRAM ? { rover: true } : {}),
  })),
  page("projects", "/projects/"),
  page("sign-language", "/projects/sign-language/", {
    hash: "projects/sign-language",
    nav: "projects",
  }),
  page("space", "/space/"),
  page("services", "/services/"),
  page("about", "/about/"),
  page("contact", "/contact/"),
];

/** A page by name ("about", "program-03", ...). */
export function route(name) {
  const found = ROUTES.find((r) => r.name === name);
  if (!found) throw new Error(`No page named ${name}`);
  return found;
}

/** The URL of a page by name. */
export const url = (name) => route(name).path;

/** The page of a program, by its number ("01" … "05"). */
export const programPage = (n) => route(`program-${n}`);
