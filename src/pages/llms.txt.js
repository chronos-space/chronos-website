// llms.txt (https://llmstxt.org/): a short, plain summary of the site for AI
// tools, generated from src/data so it never disagrees with the pages.
import {
  CITY,
  COUNTRY,
  DESCRIPTION,
  EMAIL,
  FOUNDED,
  PHONE,
  STREET,
} from "../data/identity.js";
import { ROUTES } from "../data/routes.js";
import { ORGANIZATION, SITE_NAME, pageMeta } from "../data/seo.js";
import { programs } from "../data/programs.js";

export function GET({ site }) {
  const url = (path) => new URL(path, site).href;
  const page = (name) => {
    const route = ROUTES.find((r) => r.name === name);
    const { title, description } = pageMeta(route);
    return `- [${title.replace(` — ${SITE_NAME}`, "")}](${url(route.path)}): ${description}`;
  };
  const program = (p) => {
    const route = ROUTES.find((r) => r.program === p.n);
    return `- [${p.title}](${url(route.path)}): ${p.summary} For: ${p.aud}. Format: ${p.duration}. ${p.schedule}.`;
  };
  const text = [
    `# ${ORGANIZATION.name}`,
    "",
    `> ${ORGANIZATION.description}`,
    "",
    DESCRIPTION.join("\n\n"),
    "",
    `Founded ${FOUNDED} in ${CITY}, ${COUNTRY}. Programs launch gradually; ask the team about current availability. Contact: ${EMAIL}, WhatsApp ${PHONE}, or the contact page. Address: ${STREET}, ${CITY}, ${COUNTRY}.`,
    "",
    "## Programs",
    "",
    ...programs.map(program),
    "",
    "## About Chronos",
    "",
    ...["about", "projects", "space", "services", "contact"].map(page),
    "",
  ].join("\n");
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
