// The homepage film in its quieter forms, and the Coming soon page. The film
// playing on scroll is covered by "the home journey loads…" in site.spec.js.
import { chapters } from "../../src/data/journey.js";
import { upcoming } from "../../src/data/upcoming.js";
import { expect, go, newContext, test, urlFor } from "./helpers.js";

test("with reduced motion the journey is a page of stills, not a film", async ({
  browser,
}) => {
  const context = await newContext(browser, { reducedMotion: "reduce" });
  const page = await context.newPage();
  await go(page, "home");
  const journey = page.locator(".chronos-journey");
  await expect(journey).toHaveAttribute("data-journey-ready", "still");
  await expect(journey.locator("canvas")).toHaveCount(0);
  const stills = journey.locator(".journey-chapter .journey-still img");
  await expect(stills).toHaveCount(chapters.length);
  for (const [i, chapter] of chapters.entries()) {
    await expect(stills.nth(i)).toHaveAttribute("alt", chapter.alt);
    await expect(journey.locator(".journey-chapter").nth(i)).toBeVisible();
  }
  // Every still really loads once it's scrolled to.
  await stills.last().scrollIntoViewIfNeeded();
  await expect
    .poll(() => stills.last().evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await context.close();
});

test("without JavaScript the journey still shows every chapter and its still", async ({
  browser,
}) => {
  const context = await newContext(browser, { javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(urlFor("home"));
  const journey = page.locator(".chronos-journey");
  await expect(journey.locator(".journey-chapter")).toHaveCount(
    chapters.length,
  );
  await expect(journey.locator("h1")).toBeVisible();
  await expect(journey.locator(".journey-still img").first()).toBeVisible();
  await context.close();
});

test("on a metered connection the film is one still per chapter", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true, effectiveType: "4g" },
    });
  });
  const frames = [];
  page.on("request", (request) => {
    if (/\.avif$/.test(new URL(request.url()).pathname)) frames.push(request);
  });
  await go(page, "home");
  const journey = page.locator(".chronos-journey");
  await expect(journey).toHaveAttribute("data-journey-ready", "true");
  await expect(journey.locator(".journey-media canvas")).toHaveCount(1);
  expect(frames).toHaveLength(0);
});

test("the Coming soon page lists what isn't ready, and a marker links to its entry", async ({
  page,
}) => {
  await go(page, "coming-soon");
  const parts = page.locator(".soon-part");
  await expect(parts).toHaveCount(upcoming.length);
  for (const [i, part] of upcoming.entries())
    await expect(parts.nth(i)).toContainText(part.title);
  // The home page's film section says the film is coming and links to it.
  await go(page, "home");
  await page.locator('.lab-soon a[href$="#film"]').click();
  await expect(page).toHaveURL(/\/coming-soon\/#film$/);
  await expect(page.locator("#film")).toBeInViewport();
  await expect(page.locator(".soon-part:target")).toContainText(
    "The Chronos film",
  );
});
