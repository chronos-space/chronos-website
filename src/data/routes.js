// Every page of the site: its URL, and the old `#` address that redirects to it.
// The navigation, the templates, the hash redirect and the tests all use this.

export const ROUTES = [
  { name: "home", hash: "home", path: "/", nav: "home" },
  { name: "programs", hash: "programs", path: "/programs/", nav: "programs" },
  {
    name: "program-01",
    hash: "programs/01",
    path: "/programs/pre-university/",
    nav: "programs",
    program: "01",
    rover: true,
  },
  {
    name: "program-02",
    hash: "programs/02",
    path: "/programs/applied-skills/",
    nav: "programs",
    program: "02",
  },
  {
    name: "program-03",
    hash: "programs/03",
    path: "/programs/incubation/",
    nav: "programs",
    program: "03",
  },
  {
    name: "program-04",
    hash: "programs/04",
    path: "/programs/enterprise-support/",
    nav: "programs",
    program: "04",
  },
  {
    name: "program-05",
    hash: "programs/05",
    path: "/programs/consulting/",
    nav: "programs",
    program: "05",
  },
  { name: "projects", hash: "projects", path: "/projects/", nav: "projects" },
  {
    name: "sign-language",
    hash: "projects/sign-language",
    path: "/projects/sign-language/",
    nav: "projects",
  },
  { name: "space", hash: "space", path: "/space/", nav: "space" },
  { name: "services", hash: "services", path: "/services/", nav: "services" },
  { name: "about", hash: "about", path: "/about/", nav: "about" },
  { name: "contact", hash: "contact", path: "/contact/", nav: "contact" },
];

/** The URL of a page, from its old `#` address ("programs/01" → "/programs/pre-university/"). */
export function pathFor(hash) {
  const route = ROUTES.find((r) => r.hash === hash);
  if (!route) throw new Error(`No page for #${hash}`);
  return route.path;
}

/** The page for a program number ("01" … "05"). */
export const programRoute = (n) => ROUTES.find((r) => r.program === n);
