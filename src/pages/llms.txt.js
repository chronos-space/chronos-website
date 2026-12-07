// llms.txt (https://llmstxt.org/): a short, plain summary of the site for AI
// tools, generated from src/data so it never disagrees with the pages.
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
    "Chronos is an engineering lab and startup incubator in Beirut, Lebanon. It incubates startups that solve real-life problems, starting with Lebanon's, and develops products made in Lebanon for local and export markets. It helps students build their projects, from the Pre-University Program for grades 11–12 to university projects it develops into viable products, and trains university students and graduates in applied skills. It also offers engineering, software and 3D printing services to individuals, businesses and institutions. The lab is a working environment for electronics, design, fabrication and assembly. Programs launch gradually; ask the team about current availability. Public contact details are not published yet: use the contact page.",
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
