// Accessibility: axe checks every page, and the 404 page, against the WCAG 2.2
// A and AA rules at desktop and phone sizes. Any serious or critical violation
// fails the test.
//
// Pages are checked as a reader finally sees them: with reduced motion, so
// every block is already revealed; with every <details> open; with the 3D
// exhibits loaded; and without the film-grain overlay, which is decoration
// (6–9% opaque noise) that stops axe from measuring the text colours behind it.
import AxeBuilder from "@axe-core/playwright";
import { ROUTES, pageHas3D } from "../site.js";
import {
  expect,
  go,
  roverReady,
  roverScroll,
  test,
  urlFor,
} from "./helpers.js";

const WCAG = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
];

// Failures that can only be fixed by changing how the site looks, which needs
// the owners' approval. The rule stays on for everything else; only these
// elements are skipped. Remove an entry once the owners have decided.
const KNOWN = {
  "color-contrast": [
    // Small text in the light red #b6544e on the dark #08151e or #0d202c
    // backgrounds: 3.84:1 and 3.46:1, where 4.5:1 is needed. Fixing it means a
    // lighter red (or larger text).
    ".lab-number", // the numbers 01–04: home, programs, each program, services
    ".lab-phases span", // "01 / FIRST" … in the phased rollout: programs
    ".lab-status", // "NO LIVE SCHEDULE CONNECTED": the space
    ".pd-process span", // "01" … in the enterprise process: product development
    // The current chapter's number in the journey's chapter navigation: home.
    '.journey-nav button[aria-current="step"] span',
    // The huge, faint "01" behind each program map is decoration (aria-hidden),
    // which WCAG 1.4.3 exempts; making it readable would change the design.
    ".lab-map-number",
  ],
  "link-in-text-block": [
    // The link to Program 03 in the renumbering note on the consulting page
    // is told apart from the text only by its colour. An underline would fix
    // it.
    ".lab-route-migration .lab-link",
  ],
};

const SIZES = {
  desktop: { width: 1440, height: 1000 },
  phone: { width: 390, height: 844 },
};

const PAGES = [
  ...ROUTES.map((route) => ({ name: route.name, path: urlFor(route.name) })),
  { name: "404", path: "/no-such-page/" },
];

/** Serious and critical violations on the page as it is now. */
async function seriousViolations(page) {
  const scans = [
    new AxeBuilder({ page }).withTags(WCAG).disableRules(Object.keys(KNOWN)),
    ...Object.entries(KNOWN).map(([rule, selectors]) =>
      selectors.reduce(
        (scan, selector) => scan.exclude(selector),
        new AxeBuilder({ page }).withRules([rule]),
      ),
    ),
  ];
  const violations = [];
  for (const scan of scans)
    violations.push(...(await scan.analyze()).violations);
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      rule: v.id,
      impact: v.impact,
      help: v.help,
      elements: v.nodes.map((n) => n.target.join(" ")),
    }));
}

/** Wait until the page is complete, then show everything a reader can open. */
async function settle(page) {
  await page.locator("#app > *").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Exhibits load when they come near the screen: visit each one.
  for (const exhibit of await page
    .locator("#hero-canvas, #space-visual, [data-scene]")
    .all()) {
    await exhibit.scrollIntoViewIfNeeded();
    await exhibit.locator("canvas, .webgl-message").first().waitFor();
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() =>
    [
      ...document.querySelectorAll("#hero-canvas, #space-visual, [data-scene]"),
    ].every((el) => el.querySelector("canvas, .webgl-message")),
  );
  if (await page.locator(".rover-narrative").count()) await roverReady(page);
  // The homepage journey, and each exhibit of the Programs page, once it has
  // loaded (or given up).
  if (await page.locator(".chronos-journey").count())
    await page.locator(".chronos-journey[data-journey-ready]").waitFor();
  for (const kind of ["rover", "network", "glove", "workspace"]) {
    const exhibit = page.locator(`.pe-${kind}`);
    if (!(await exhibit.count())) continue;
    await exhibit.scrollIntoViewIfNeeded();
    await page.locator(`.pe-${kind}[data-${kind}-ready]`).waitFor();
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.evaluate(() => {
    for (const details of document.querySelectorAll("details"))
      details.open = true;
  });
  // Through the element's style: the CSP blocks inline <style> tags.
  await page.evaluate(() =>
    document
      .querySelector(".grain")
      ?.style.setProperty("display", "none", "important"),
  );
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const [size, viewport] of Object.entries(SIZES))
    for (const { name, path } of PAGES)
      // A page with 3D is checked with it drawn: its controls and labels too.
      test(`axe: ${name} (${size})${pageHas3D(name) ? " @webgl" : ""}`, async ({
        page,
        errors,
      }) => {
        await page.setViewportSize(viewport);
        const response = await page.goto(path);
        expect(response.status()).toBe(name === "404" ? 404 : 200);
        await settle(page);
        expect(await seriousViolations(page), `${path} at ${size}`).toEqual([]);
        // The browser logs the 404 response itself; that one is expected.
        if (name === "404")
          errors.splice(
            0,
            errors.length,
            ...errors.filter((e) => !e.includes("404")),
          );
      });
});

test("the skip link is the first stop and only shows with focus", async ({
  page,
}) => {
  await go(page, "about");
  const skip = page.locator(".skip-link");
  expect((await skip.boundingBox()).width).toBeLessThanOrEqual(1);
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toHaveText("Skip to content");
  expect((await skip.boundingBox()).width).toBeGreaterThan(50);
  await page.keyboard.press("Enter");
  await expect(page.locator("#app")).toBeFocused();
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => !!document.activeElement.closest("#app")),
  ).toBe(true);
});

// The end of the rover story, where the model can be inspected: the canvas,
// the part labels and the "Explore the rover" panel take keyboard focus.
for (const [size, viewport] of Object.entries(SIZES))
  test(`axe: the rover's inspection mode (${size}) @webgl`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(urlFor("program-01"));
    await roverReady(page);
    // settle() scrolls back to the top, so it comes first.
    await settle(page);
    await roverScroll(page, 0.95);
    await expect(page.locator(".story-inspection")).toBeVisible();
    expect(await seriousViolations(page), `rover at ${size}`).toEqual([]);
  });
