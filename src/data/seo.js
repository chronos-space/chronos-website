// Titles, descriptions and structured data (JSON-LD) for every page.
//
// Everything here comes from copy that is visible on the page, or from
// the modules in src/data/. Structured data must match what people can read:
// the city, email and phone (shown on Contact and in the footer), but no
// street address, dates or prices until the site shows them.
import {
  ALTERNATE_NAME,
  CITY,
  EMAIL,
  NAME,
  ONE_LINE,
  PHONE,
} from "./identity.js";
import { programs } from "./programs.js";

// The name and description come from identity.js, the one place they are
// written (the owners' wording, 2026-12-07).
export const SITE_NAME = NAME;

/** Facts about Chronos that the site shows (header, footer, home page). */
export const ORGANIZATION = {
  name: NAME,
  alternateName: ALTERNATE_NAME,
  description: ONE_LINE,
  country: "LB",
};

const PAGES = {
  home: {
    title: "Chronos — Engineering lab and startup incubator in Lebanon",
    description: ORGANIZATION.description,
  },
  programs: {
    title: "Programs",
    description:
      "Four connected programs: pre-university and applied-skills training, product development and startup incubation, and engineering services. They launch gradually.",
  },
  projects: {
    title: "Projects and product development",
    description:
      "Products and startups in development at Chronos: university projects and Chronos’s own, from idea to production.",
  },
  "sign-language": {
    title: "Sign Language Project",
    description:
      "A project in development at Chronos. Its technical brief, team and stage will be published as the work is documented.",
  },
  space: {
    title: "The space",
    description:
      "Shared tools, workspace, and technical knowledge support hands-on training and product development.",
  },
  services: {
    title: "Engineering, software and 3D printing services",
    description:
      "Engineering, software and 3D printing for individuals, businesses and institutions, by the lab’s team and students. Revenue is reinvested in the lab.",
  },
  about: {
    title: "Our story",
    description:
      "Expertise compounds when people can commit to work that endures. That is the relationship with time behind the name Chronos.",
  },
  contact: {
    title: "Contact",
    description:
      "A program, a project, a technical question, or a collaboration. Tell the team what you have in mind.",
  },
  "coming-soon": {
    title: "Coming soon",
    description:
      "The parts of Chronos that are still being built: the Arabic version, the lab’s film, project records, photography and program dates. Published when ready.",
  },
  "not-found": {
    title: "Page not found",
    description: "The page you asked for doesn’t exist, or it has moved.",
  },
};

const fullTitle = (title) =>
  title.startsWith(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;

/** Title and description of a route from src/data/routes.js (or "not-found"). */
export function pageMeta(route) {
  const program = programs.find((p) => p.n === route?.program);
  if (program) {
    // Search engines cut descriptions at about 200 characters.
    const full = `${program.summary} ${program.aud}. ${program.duration}.`;
    return {
      title: fullTitle(program.title),
      description: full.length <= 200 ? full : program.summary,
    };
  }
  const page = PAGES[route?.name ?? "not-found"];
  return { title: fullTitle(page.title), description: page.description };
}

// --- Structured data ------------------------------------------------------

/**
 * The JSON-LD objects for a page.
 * @param {object} options
 * @param {object} [options.route] the route, or nothing for the 404 page
 * @param {URL} options.site the site's base URL
 * @param {string} options.logo the logo's URL path
 */
export function structuredData({ route, site, logo }) {
  const url = (path) => new URL(path, site).href;
  const orgId = url("/#organization");
  const graph = [
    {
      "@type": "EducationalOrganization",
      "@id": orgId,
      name: ORGANIZATION.name,
      alternateName: ORGANIZATION.alternateName,
      description: ORGANIZATION.description,
      url: url("/"),
      logo: url(logo),
      address: {
        "@type": "PostalAddress",
        addressLocality: CITY,
        addressCountry: ORGANIZATION.country,
      },
      // Shown on the Contact page and in every page's footer.
      email: EMAIL,
      telephone: PHONE.replaceAll(" ", ""),
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "general inquiries",
        email: EMAIL,
        telephone: PHONE.replaceAll(" ", ""),
      },
    },
  ];
  if (route?.name === "home")
    graph.push({
      "@type": "WebSite",
      name: ORGANIZATION.name,
      alternateName: ORGANIZATION.alternateName,
      url: url("/"),
      publisher: { "@id": orgId },
    });

  const program = programs.find((p) => p.n === route?.program);
  if (program) {
    // Programs 01 and 02 are courses. 03 (product development) and 04
    // (consulting) are services.
    const isCourse = ["01", "02"].includes(program.n);
    graph.push({
      "@type": isCourse ? "Course" : "Service",
      name: program.title,
      description: `${program.summary} ${program.detail}`,
      url: url(route.path),
      provider: { "@id": orgId },
      ...(isCourse
        ? {
            audience: { "@type": "Audience", audienceType: program.aud },
            teaches: program.subjects,
          }
        : {
            audience: {
              "@type": "BusinessAudience",
              audienceType: program.aud,
            },
          }),
    });
  }

  const crumbs = breadcrumbs(route);
  if (crumbs.length > 1)
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, path], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: url(path),
      })),
    });

  return { "@context": "https://schema.org", "@graph": graph };
}

function breadcrumbs(route) {
  if (!route || route.name === "home") return [];
  const home = ["Home", "/"];
  const program = programs.find((p) => p.n === route.program);
  if (program)
    return [home, ["Programs", "/programs/"], [program.title, route.path]];
  if (route.name === "sign-language")
    return [
      home,
      ["Projects", "/projects/"],
      ["Sign Language Project", route.path],
    ];
  return [home, [PAGES[route.name].title, route.path]];
}
