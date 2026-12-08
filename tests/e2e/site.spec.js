// Behaviour of the shared site: layout, navigation and every interaction.
import { equipment } from "../../src/data/equipment.js";
import {
  FOUNDED,
  KIND,
  MAP,
  PROFILES,
  PURPOSE,
} from "../../src/data/identity.js";
import { programs } from "../../src/data/programs.js";
import { people, personalSites } from "../../src/data/people.js";
import { ROUTES } from "../site.js";
import {
  expect,
  expectAt,
  go,
  hrefFor,
  layout,
  newContext,
  roverReady,
  test,
} from "./helpers.js";

const pages = ROUTES.filter((r) => !r.rover).map((r) => r.name);

for (const [width, height] of [
  [1440, 1000],
  [1024, 768],
  [390, 844],
  [320, 568],
]) {
  test(`every page fits a ${width}×${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const name of pages) {
      await go(page, name);
      expect(await layout(page), name).toEqual({
        overflow: false,
        headingFits: true,
        footerIsLast: true,
        startsAtTop: true,
      });
    }
  });
}

test("the navigation marks the current page", async ({ page }) => {
  await go(page, "programs");
  await expect(page.locator('.nav a[aria-current="page"]')).toHaveText(
    "Programs",
  );
  // One call to action in the header, "Let's talk", to the contact page.
  await expect(page.locator(".nav-header-cta")).toHaveAttribute(
    "href",
    hrefFor("contact"),
  );
});

// Only the scrolling and links: the exhibits have their own test below.
test("the programs exhibition scrolls to each program and links to its page", async ({
  page,
}) => {
  await go(page, "programs");
  await expect(page.locator(".pe-scene")).toHaveCount(4);
  const buttons = page.locator(".pe-navigation [data-program-go]");
  await expect(buttons).toHaveCount(4);
  // The numbered buttons and their keys scroll to a program.
  await buttons.first().focus();
  await page.keyboard.press("End");
  await expect(buttons.nth(3)).toHaveAttribute("aria-current", "step");
  await buttons.nth(1).click();
  await expect(buttons.nth(1)).toHaveAttribute("aria-current", "step");
  await buttons.nth(3).click();
  await expect(buttons.nth(3)).toHaveAttribute("aria-current", "step");
  await page
    .locator("#program-scene-04")
    .getByRole("link", { name: "Explore Program" })
    .click();
  await expectAt(page, "program-04");
  await expect(page.locator("h1")).toContainText("EXPERTISE PUT TO WORK");
  await page.goBack();
  await expectAt(page, "programs");
  await page.goForward();
  await expectAt(page, "program-04");
  await page.reload();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("each program's exhibit film loads", async ({ page }) => {
  await go(page, "programs");
  const buttons = page.locator(".pe-navigation [data-program-go]");
  for (const [i, kind] of [
    "rover",
    "network",
    "glove",
    "workspace",
  ].entries()) {
    // Each exhibit starts when its program is on screen.
    await buttons.nth(i).click();
    await expect(buttons.nth(i)).toHaveAttribute("aria-current", "step");
    const exhibit = page.locator(`.pe-${kind}`);
    await expect(exhibit, kind).toHaveAttribute(`data-${kind}-ready`, "true");
    await expect(exhibit.locator("canvas"), kind).toHaveCount(1);
  }
});

test("the space lists its areas of work", async ({ page }) => {
  await go(page, "space");
  const areas = page.locator(".lab-equipment-list li");
  await expect(areas).toHaveCount(equipment.length);
  for (const [i, [category, name]] of equipment.entries()) {
    await expect(areas.nth(i).locator("h3")).toHaveText(name);
    await expect(areas.nth(i)).toContainText(category.toUpperCase());
  }
});

test("service details open", async ({ page }) => {
  await go(page, "services");
  await page.locator(".lab-service-list summary").first().click();
  await expect(
    page.locator(".lab-service-list details").first(),
  ).toHaveAttribute("open", "");
});

test("the team", async ({ page }) => {
  await go(page, "about");
  await expect(page.locator(".lab-people .lab-person")).toHaveCount(
    people.length,
  );
  // Only names with a personal site are links, to that site.
  const linked = Object.entries(personalSites);
  await expect(page.locator(".lab-people a")).toHaveCount(linked.length);
  for (const [name, site] of linked)
    await expect(
      page.locator(".lab-person h3 a", { hasText: name }),
    ).toHaveAttribute("href", site.url);
});

test("Our story gives Chronos at a glance", async ({ page }) => {
  await go(page, "about");
  const glance = page.locator("#at-a-glance");
  const fact = (label) =>
    glance.locator(".lab-facts > div", {
      has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }),
    });
  await expect(fact("WHAT IT IS").locator("dd")).toHaveText(KIND);
  await expect(fact("FOUNDED").locator("dd")).toHaveText(FOUNDED);
  await expect(fact("BASED IN").locator("dd")).toHaveText("Beirut, Lebanon");
  await expect(fact("TEAM").locator("dd")).toHaveText(
    "Nine engineers and software developers",
  );
  await expect(fact("TEAM").locator("a")).toHaveAttribute("href", "#people");
  await expect(fact("PURPOSE").locator("dd")).toHaveText(`${PURPOSE}.`);
  // Each program, linked to its page.
  const links = fact("PROGRAMS").locator("a");
  await expect(links).toHaveText(programs.map((p) => p.title));
  for (const p of programs)
    await expect(links.filter({ hasText: p.title })).toHaveAttribute(
      "href",
      hrefFor(`program-${p.n}`),
    );
  await expect(
    fact("CONTACT").locator('a[href="mailto:team@chronosleb.com"]'),
  ).toBeVisible();
});

test("the contact form opens an email or a WhatsApp message, ready to send", async ({
  page,
}) => {
  // WhatsApp opens in a new window: record it instead.
  await page.addInitScript(() => {
    window.open = (url) => (document.documentElement.dataset.opened = url);
  });
  await go(page, "contact");
  // The details beside the form, as links.
  await expect(
    page.locator('.lab-contact a[href="mailto:team@chronosleb.com"]'),
  ).toHaveText("team@chronosleb.com");
  await expect(
    page.locator('.lab-contact a[href="https://wa.me/96171170226"]'),
  ).toHaveText("+961 71 170 226");
  // The address, written as on the Google Business Profile, opens the map.
  await expect(page.locator(`.lab-contact a[href="${MAP}"]`)).toHaveText(
    "VFWM+H44, Makdisi, Beirut, Lebanon",
  );
  await page.fill("#name", "Browser QA");
  await page.fill("#email", "qa@example.com");
  await page.fill("#message", "Test inquiry, not sent.");
  await page.getByRole("button", { name: "Send by email" }).click();
  const mail = await page.locator("#contact-form").getAttribute("data-sent");
  expect(mail).toMatch(/^mailto:team@chronosleb\.com\?subject=/);
  expect(decodeURIComponent(mail)).toContain("Test inquiry, not sent.");
  expect(decodeURIComponent(mail)).toContain("Browser QA (qa@example.com)");
  await page.getByRole("button", { name: "Send on WhatsApp" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-opened",
    /^https:\/\/wa\.me\/96171170226\?text=.*Test%20inquiry/,
  );
});

test("every page's footer gives the email, WhatsApp, the address and the profiles", async ({
  page,
}) => {
  for (const name of ["home", "about", "contact"]) {
    await go(page, name);
    await expect(
      page.locator('.footer-contact a[href="mailto:team@chronosleb.com"]'),
      name,
    ).toBeVisible();
    await expect(
      page.locator('.footer-contact a[href="https://wa.me/96171170226"]'),
      name,
    ).toBeVisible();
    await expect(
      page.locator(`.footer-contact a[href="${MAP}"]`),
      name,
    ).toHaveText("VFWM+H44, Makdisi, Beirut");
    // The same URLs as structured data's sameAs, marked as Chronos's own.
    for (const [label, href] of PROFILES) {
      const link = page.locator(`.footer-contact a[href="${href}"]`);
      await expect(link, `${name}: ${label}`).toBeVisible();
      await expect(link).toHaveText(label);
      await expect(link).toHaveAttribute("rel", "me");
    }
  }
});

test("without JavaScript: the contact form can't send, the rover story reads", async ({
  browser,
}) => {
  const context = await newContext(browser, { javaScriptEnabled: false });
  const page = await context.newPage();
  await go(page, "contact");
  await page.fill("#name", "Browser QA");
  await page.fill("#email", "qa@example.com");
  await page.fill("#message", "Test inquiry, not sent.");
  await expect(
    page.getByRole("button", { name: "Send by email" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Send on WhatsApp" }),
  ).toBeDisabled();
  await page.press("#name", "Enter");
  expect(page.url()).not.toContain("qa%40example.com");
  await go(page, "program-01");
  await expect(page.locator(".story-caption-0")).toBeVisible();
  await expect(page.locator(".story-transcript")).toBeVisible();
  await expect(page.locator(".story-loading")).toBeHidden();
  await context.close();
});

test("the home journey loads, moves between chapters and can be skipped", async ({
  page,
}) => {
  await go(page, "home");
  const journey = page.locator(".chronos-journey");
  await expect(journey).toHaveAttribute("data-journey-ready", "true");
  await expect(journey.locator(".journey-media canvas")).toHaveCount(1);
  await expect(journey.locator(".journey-chapter")).toHaveCount(5);
  const chapters = journey.locator(".journey-nav [data-journey-go]");
  await chapters.nth(2).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  // The chapter changes as the film catches up with the scroll.
  await expect(chapters.nth(2)).toHaveAttribute("aria-current", "step");
  await journey.getByRole("button", { name: /Skip story/ }).click();
  await expect(page.locator("#home-content")).toBeFocused();
});

test("the journey's chapters follow the scroll while its film is still loading", async ({
  page,
}) => {
  // Hold the film's frames back, so it never has one to draw.
  await page.route(/\.avif(\?|$)/, () => {});
  await go(page, "home");
  const journey = page.locator(".chronos-journey");
  await expect(journey).toHaveClass(/journey-enhanced/);
  const chapters = journey.locator(".journey-nav [data-journey-go]");
  await chapters.nth(2).click();
  await expect(chapters.nth(2)).toHaveAttribute("aria-current", "step");
  await expect(journey.locator(".journey-chapter").nth(2)).toHaveAttribute(
    "data-active",
    "true",
  );
  await expect(journey).not.toHaveAttribute("data-journey-ready", "true");
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("when the journey's film can't load, its story is shown as text", async ({
  page,
  errors,
}) => {
  // Neither the film's frames nor the stills it falls back to.
  await page.route(
    /\.avif(\?|$)|\/(wide|tall)-\d-\w+\.[\w-]+\.webp(\?|$)/,
    (route) => route.abort(),
  );
  await go(page, "home");
  const journey = page.locator(".chronos-journey");
  await expect(journey).toHaveAttribute("data-journey-ready", "fallback");
  await expect(journey).toHaveClass(/journey-fallback/);
  await expect(journey.locator(".journey-chapter").nth(4)).toBeVisible();
  await expect(journey.locator(".journey-loading")).toContainText(
    "couldn't load",
  );
  // The blocked pictures are expected here.
  errors.splice(
    0,
    errors.length,
    ...errors.filter((e) => !/ERR_FAILED|Failed to (fetch|load)/.test(e)),
  );
});

test("without IntersectionObserver, the journey, the exhibit films and the rover still work @webgl", async ({
  page,
}) => {
  await page.addInitScript(() => delete window.IntersectionObserver);
  await go(page, "home");
  await expect(page.locator(".chronos-journey")).toHaveAttribute(
    "data-journey-ready",
    "true",
  );
  await go(page, "programs");
  const buttons = page.locator(".pe-navigation [data-program-go]");
  for (const [i, kind] of [
    "rover",
    "network",
    "glove",
    "workspace",
  ].entries()) {
    // Each exhibit starts when its program is on screen.
    await buttons.nth(i).click();
    await expect(page.locator(`.pe-${kind}`), kind).toHaveAttribute(
      `data-${kind}-ready`,
      "true",
    );
  }
  await go(page, "space");
  await expect(page.locator('[data-film="circuit"]')).toHaveAttribute(
    "data-circuit-ready",
    "true",
  );
  await go(page, "program-01");
  await roverReady(page);
});

test("the glove and the circuit board films load and play as they scroll", async ({
  page,
}) => {
  for (const [name, kind] of [
    ["projects", "glove"],
    ["sign-language", "glove"],
    ["space", "circuit"],
  ]) {
    await go(page, name);
    const film = page.locator(`[data-film="${kind}"]`);
    await expect(film, name).toHaveAttribute("role", "img");
    await expect(film, name).toHaveAttribute("aria-label", /\w/);
    // The still is in the page before any script runs.
    await expect(film.locator(".lab-film-still"), name).toHaveCount(1);
    await film.scrollIntoViewIfNeeded();
    await expect(film, name).toHaveAttribute(`data-${kind}-ready`, "true");
    await expect(film.locator("canvas"), name).toHaveCount(1);
  }
});

test("the mobile menu opens, closes with Escape, and closes on navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, "home");
  const toggle = page.locator("#menu-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await page.locator(`#nav a[href="${hrefFor("services")}"]`).click();
  await expectAt(page, "services");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("the light theme: the header switch turns it on, it's kept, and the film and footer stay dark", async ({
  page,
}) => {
  const root = page.locator("html");
  const toggle = page.locator("#theme-toggle");
  const ground = (selector) =>
    page
      .locator(selector)
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  await go(page, "about");
  await expect(root).not.toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  const darkFooter = await ground(".footer");

  await toggle.click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toHaveAttribute("aria-label", "Dark mode");
  await expect(page.locator("#theme-color")).toHaveAttribute(
    "content",
    "#e3ecef",
  );
  expect(await ground(".footer")).toBe(darkFooter);

  // Kept for the next page, applied before it paints.
  await go(page, "home");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".chronos-journey h1")).toHaveCSS(
    "color",
    "rgb(227, 236, 239)",
  );

  await toggle.click();
  await expect(root).not.toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("chronos-theme"))).toBe(
    "dark",
  );

  // The address can set it too, for sharing a look.
  await page.goto(`${hrefFor("services")}?theme=light`);
  await expect(root).toHaveAttribute("data-theme", "light");
});

test("content is in place as the page loads, without fading in", async ({
  browser,
}) => {
  const context = await newContext(browser, {
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await go(page, "about");
  const persons = page.locator(".lab-person");
  await expect(persons).toHaveCount(people.length);
  // The last person, far below the fold, before any scrolling.
  await expect(persons.last()).toHaveCSS("opacity", "1");
  await expect(persons.last()).toHaveCSS("transform", "none");
  await context.close();
});

for (const [width, height] of [
  [1440, 1000],
  [390, 844],
]) {
  test(`the header and footer are the same on the rover page (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const chrome = () =>
      page.evaluate(() => {
        const style = (selector) => {
          const s = getComputedStyle(document.querySelector(selector));
          return [
            s.background,
            s.color,
            s.border,
            s.padding,
            s.font,
            s.borderRadius,
          ];
        };
        return {
          styles: [
            ".header",
            "#nav",
            ".nav-cta",
            ".footer",
            ".footer p",
            ".footer-links",
            ".footer-bottom",
          ].map(style),
          logo: document
            .querySelector(".header .brand-logo")
            .getAttribute("src"),
          links: [...document.querySelectorAll("#nav a")].map((a) => [
            a.textContent,
            a.getAttribute("href"),
          ]),
        };
      });
    await go(page, "home");
    const expected = await chrome();
    await go(page, "program-01");
    // Once the rover story has set up (without WebGL, as its transcript).
    await page.locator(".rover-narrative:not(.rover-is-loading)").waitFor();
    expect(await chrome()).toEqual(expected);
    await expect(page.locator(".nav-header-cta")).toHaveCount(1);
    await expect(page.locator("body.lab-site")).toHaveCount(0);
    if (width === 390) {
      await page.locator("#menu-toggle").click();
      await expect(page.locator(".nav-sheet-cta")).toBeVisible();
      await expect(page.locator("#nav")).toHaveCSS(
        "background-color",
        "rgb(8, 21, 30)",
      );
      await page.locator(".nav-sheet-cta").click();
      await expectAt(page, "contact");
      await expect(page.locator("#menu-toggle")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
  });
}
