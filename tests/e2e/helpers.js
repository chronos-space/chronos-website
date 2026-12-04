// Shared helpers for the browser tests.
import { test as base, expect } from "@playwright/test";
import { hrefFor, urlFor } from "../site.js";

export { expect, hrefFor, urlFor };

/** `test` that fails when the page logs an error or throws. */
export const test = base.extend({
  errors: [
    async ({ page }, use) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await use(errors);
      expect(errors, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});

/** A new browser context with the project's settings (base URL and so on). */
export function newContext(browser, options = {}) {
  return browser.newContext({ ...base.info().project.use, ...options });
}

/** Open a page and wait until its content and fonts are in place. */
export async function go(page, name) {
  await page.goto(urlFor(name));
  await page.locator("#app > *").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Wait until the address bar shows the given page. */
export async function expectAt(page, name) {
  const url = urlFor(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await expect(page).toHaveURL(new RegExp(`${url}$`));
}

/** Facts about the layout that must hold on every page and screen size. */
export function layout(page) {
  return page.evaluate(() => {
    const footer = document.querySelector(".footer").getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("h1"));
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      headingFits: [...range.getClientRects()].every(
        (r) => r.left >= 0 && r.right <= innerWidth + 1,
      ),
      footerIsLast:
        Math.abs(
          footer.bottom + scrollY - document.documentElement.scrollHeight,
        ) < 2,
      startsAtTop: scrollY === 0,
    };
  });
}

// --- The rover ---------------------------------------------------------------

export async function roverReady(page) {
  await page.waitForFunction(
    () => document.querySelector(".rover-narrative")?.roverExperience?.loaded,
    null,
    { timeout: 60_000 },
  );
}

/** Scroll the rover story to progress p (0 to 1) and wait until it's drawn there. */
export async function roverScroll(page, p) {
  await page.evaluate((p) => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    const top =
      scrollY + e.section.getBoundingClientRect().top - e.top + e.travel * p;
    window.scrollTo({ top, behavior: "instant" });
  }, p);
  await page.waitForFunction((p) => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    return !e.frame && Math.abs(e.progress - p) < 0.002;
  }, p);
  // Two more frames, so captions and annotations have caught up.
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}

/** The rover's state, as the old browser checks measured it. */
export function roverState(page) {
  return page.evaluate(() => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    const points = [];
    for (const part of e.model.parts)
      if (part.group.visible)
        for (const point of part.cameraHull)
          points.push(
            point
              .clone()
              .applyMatrix4(part.group.matrixWorld)
              .project(e.camera)
              .toArray(),
          );
    let worldError = 0;
    e.model.root.traverse((o) => {
      const original = e.model.originalWorld.get(o.uuid);
      if (original)
        o.matrixWorld.elements.forEach(
          (v, i) =>
            (worldError = Math.max(
              worldError,
              Math.abs(v - original.elements[i]),
            )),
        );
    });
    const panel = e.panels[e.stage];
    const r = panel.getBoundingClientRect();
    return {
      progress: e.progress,
      stage: e.stage,
      worldError,
      framed: points.every(
        (p) =>
          p[0] >= -1.001 &&
          p[0] <= 1.001 &&
          p[1] >= -1.001 &&
          p[1] <= 1.001 &&
          p[2] >= -1 &&
          p[2] <= 1,
      ),
      opacity: Number(panel.style.opacity),
      textFits:
        r.left >= 0 &&
        r.right <= innerWidth &&
        r.bottom < e.holder.getBoundingClientRect().bottom,
      overflow: document.documentElement.scrollWidth > innerWidth,
      view: { ...e.view },
      inspection: e.inspectionEnabled,
      meshes: e.model.stats.meshObjects,
    };
  });
}

export const roverPose = (page) =>
  page.evaluate(() =>
    document
      .querySelector(".rover-narrative")
      .roverExperience.model.parts.map((p) => p.group.matrixWorld.toArray()),
  );

/** A point on screen that hits the rover, not text over it. */
export function roverHitPoint(page) {
  return page.evaluate(() => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    const r = e.holder.getBoundingClientRect();
    const s = e.cameraSlot;
    for (let y = s.top + 20; y < s.top + s.height - 20; y += 10)
      for (let x = s.left + 20; x < s.left + s.width - 20; x += 10) {
        const node = document.elementFromPoint(r.left + x, r.top + y);
        if (!e.overContent(node) && e.hit(r.left + x, r.top + y))
          return { x: r.left + x, y: r.top + y };
      }
    return null;
  });
}

/** Drag a finger across the page with the Chrome DevTools protocol. */
export async function touchDrag(page, from, dx, dy) {
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [from],
  });
  for (let i = 1; i <= 8; i++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: from.x + (dx * i) / 8, y: from.y + (dy * i) / 8 }],
    });
    await page.waitForTimeout(16);
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(200);
}

// Simulated change for a test of the push hook. Not to be merged.
