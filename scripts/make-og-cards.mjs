#!/usr/bin/env node
// Make a link-preview card (Open Graph, 1200×630) for every page. A card
// shows the page's own headline (red where the page sets it red), its label
// and its description, in the site's fonts and colours, so a link shared on
// WhatsApp, LinkedIn or X says which page it leads to. The 404 page uses the
// home page's card. Run after
// `npm run build`, and again whenever a page's title, headline or
// description changes:
//   npm run og:cards
// Writes public/og/<page>.jpg. Commit them; they aren't shown on the site.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { programs } from "../src/data/programs.js";
import { ROUTES } from "../src/data/routes.js";
import { SITE_NAME, pageMeta } from "../src/data/seo.js";
import { KIND } from "../src/data/identity.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const file = (p) => pathToFileURL(path.join(ROOT, p)).href;
const escape = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot" }[c]};`,
  );

/** The page's headline as lines of [text, red] parts, from the built page. */
function headline(route) {
  const program = programs.find((p) => p.n === route.program);
  // A program card uses the program's theme: Program 01's page opens on the
  // rover story's first chapter instead.
  if (program)
    return [
      [
        [program.theme.replace(/\.$/, ""), false],
        [".", true],
      ],
    ];
  if (route.name === "programs")
    return [
      [
        ["PROGRAMS", false],
        [".", true],
      ],
    ];
  const html = fs.readFileSync(
    path.join(ROOT, "dist", route.path, "index.html"),
    "utf8",
  );
  const h1 = html.slice(html.indexOf("<h1"), html.indexOf("</h1>"));
  const inner = h1.slice(h1.indexOf(">") + 1);
  // The old home page's headline is one span per line, the accent one red.
  // The redesigned one is plain text ("Build it here"): it falls through to
  // the lines below.
  const spans = [...inner.matchAll(/<span([^>]*)>(.*?)<\/span>/gs)];
  if (route.name === "home" && spans.length)
    return spans.map((m) => [
      [m[2].replace(/<[^>]*>/g, ""), m[1].includes("accent")],
    ]);
  return inner
    .split(/<br\s*\/?>/)
    .map((line) =>
      line
        .split(/(<em[^>]*>.*?<\/em>)/s)
        .map((part) => [
          part
            .replace(/<[^>]*>/g, "")
            .replace(/&nbsp;|\u00a0/g, " ")
            .replace(/\s+/g, " "),
          part.startsWith("<em"),
        ])
        .filter(([text]) => text.trim()),
    )
    .filter((line) => line.length);
}

/** The small label above the headline. */
function label(route) {
  const program = programs.find((p) => p.n === route.program);
  if (program) return `PROGRAM / ${program.n} · ${program.title}`;
  return pageMeta(route)
    .title.replace(` — ${SITE_NAME}`, "")
    .replace(`${SITE_NAME} — `, "");
}

function card(route) {
  const lines = headline(route)
    .map(
      (line) =>
        `<span>${line.map(([text, red]) => (red ? `<em>${escape(text)}</em>` : escape(text))).join("")}</span>`,
    )
    .join("");
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Space Grotesk; src: url(${file("src/assets/fonts/space-grotesk-latin.woff2")}); font-weight: 300 700; }
@font-face { font-family: DM Mono; src: url(${file("src/assets/fonts/dm-mono-400-latin.woff2")}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #08151e; color: #e3ecef; font-family: Space Grotesk;
  padding: 64px 72px 56px; display: flex; flex-direction: column; overflow: hidden; }
body > * { flex-shrink: 0; }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; }
header img { height: 40px; }
.label { font: 18px/1.4 DM Mono; letter-spacing: 0.08em; color: #8fb0c2; text-transform: uppercase; }
h1 { margin-top: auto; font-weight: 500; letter-spacing: -0.035em; line-height: 0.98; text-transform: uppercase;
  font-size: var(--size); }
h1 span { display: block; }
h1 em { font-style: normal; color: #b6544e; }
p { margin-top: 26px; font-size: 26px; line-height: 1.4; color: #b3c6d0; max-width: 1000px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
footer { margin-top: 40px; padding-top: 22px; border-top: 1px solid #83a9bc33; display: flex;
  justify-content: space-between; font: 18px/1.4 DM Mono; letter-spacing: 0.04em; color: #98b0bd; }
footer b { font-weight: 400; color: #e3ecef; }
</style>
<header><img src="${file("src/assets/chronos-logo.webp")}" alt=""><span class="label">${escape(label(route))}</span></header>
<h1>${lines}</h1>
<p>${escape(pageMeta(route).description)}</p>
<footer><b>chronosleb.com</b><span>${escape(KIND)}</span></footer>`;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-cards-"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  fs.mkdirSync(path.join(ROOT, "public/og"), { recursive: true });
  for (const route of ROUTES) {
    const html = path.join(tmp, `${route.name}.html`);
    fs.writeFileSync(html, card(route));
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(() => document.fonts.ready);
    // The largest headline that fits: at most 3 lines, no word wider than
    // the card, and the whole card (label, headline, description, footer)
    // within 630 pixels.
    await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      for (let size = 112; size >= 48; size -= 4) {
        h1.style.setProperty("--size", `${size}px`);
        const fits =
          h1.scrollWidth <= h1.clientWidth &&
          h1.offsetHeight <= size * 0.98 * 3 + 4 &&
          document.documentElement.scrollHeight <= 630;
        if (fits) break;
      }
    });
    const out = path.join(ROOT, "public/og", `${route.name}.jpg`);
    await page.screenshot({ path: out, type: "jpeg", quality: 85 });
    console.log(`public/og/${route.name}.jpg: ${fs.statSync(out).size} bytes`);
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true });
}
