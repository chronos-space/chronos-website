// Behaviour of the scroll-controlled rover story (Program 01).
import {
  expect,
  go,
  hrefFor,
  newContext,
  roverHitPoint,
  roverPose,
  roverReady,
  roverScroll,
  roverState,
  test,
  touchDrag,
  urlFor,
} from "./helpers.js";

const STAGES = [0, 0.28, 0.53, 0.76, 0.95];

async function openRover(page) {
  await go(page, "program-01");
  await roverReady(page);
}

test("all five stages are framed and readable, and scrolling back is exact @webgl", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openRover(page);
  for (const [chapter, p] of STAGES.entries()) {
    await roverScroll(page, p);
    const s = await roverState(page);
    expect(s, `stage ${chapter}`).toMatchObject({
      stage: chapter,
      opacity: 1,
      framed: true,
      textFits: true,
      overflow: false,
    });
  }
  const end = await roverState(page);
  expect(end.worldError).toBeLessThan(1e-12);
  expect(end.inspection).toBe(true);
  expect(end.meshes).toBe(399);

  const pose = await roverPose(page);
  await roverScroll(page, 0.16);
  await roverScroll(page, 0.95);
  expect(await roverPose(page)).toEqual(pose);
});

test("mouse and keyboard inspection, and choosing a component @webgl", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openRover(page);
  await roverScroll(page, 0.95);
  const point = await roverHitPoint(page);
  expect(point).not.toBeNull();
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 70, point.y + 5, { steps: 8 });
  await page.mouse.up();
  expect((await roverState(page)).view.yaw).not.toBe(0);

  await page.locator(".rover-canvas canvas").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("+");
  expect((await roverState(page)).view.zoom).toBeGreaterThan(1);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  expect((await roverState(page)).framed).toBe(true);
  await page.keyboard.press("0");
  expect((await roverState(page)).view.yaw).toBe(0);

  await page.locator(".story-inspection summary").click();
  await page.selectOption(".story-inspection select", "controller");
  await expect(page.locator(".story-selection strong")).toHaveText(
    "Microcontroller",
  );
  await page.locator(".story-selection button").click();

  await roverScroll(page, 0.72);
  await expect(page.locator('[data-rover-part="controller"]')).toBeVisible();
  await page.locator('[data-rover-part="controller"]').click();
  await expect(page.locator(".story-selection strong")).toHaveText(
    "Microcontroller",
  );
});

test("a reload starts at the beginning, and other pages have no rover @webgl", async ({
  page,
}) => {
  await openRover(page);
  await roverScroll(page, 0.5);
  await page.reload();
  await roverReady(page);
  expect((await roverState(page)).progress).toBe(0);
  for (const name of [
    "home",
    "programs",
    "program-02",
    "services",
    "contact",
  ]) {
    await go(page, name);
    expect((await page.locator("#app").innerText()).length).toBeGreaterThan(50);
    await expect(page.locator(".rover-canvas")).toHaveCount(0);
  }
});

test("the programs page links to the rover, and the wheel scrolls past it @webgl", async ({
  page,
  errors,
}) => {
  // The Programs page's own exhibits aren't what this tests: leave them out,
  // so they don't slow the rover down.
  await page.route("**/programs-exhibits.*.js", (route) => route.abort());
  await go(page, "programs");
  await page
    .locator(`a[href="${hrefFor("program-01")}"]`)
    .first()
    .click();
  await roverReady(page);
  await roverScroll(page, 0.95);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(700, 500);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before);
  // The blocked exhibits log that they couldn't load; that's expected here.
  errors.splice(
    0,
    errors.length,
    ...errors.filter(
      (e) => !/program exhibits|ERR_FAILED|Failed to fetch/i.test(e),
    ),
  );
});

test("the Chronos model loads once and the old NASA model never does @webgl", async ({
  page,
}) => {
  const models = [];
  page.on(
    "request",
    (r) => /\.glb(\?|$)/.test(r.url()) && models.push(r.url()),
  );
  await openRover(page);
  expect(models).toHaveLength(1);
  expect(models[0]).toMatch(/chronos_rover[^/]*\.glb/);
  expect(models[0]).not.toContain("perseverance");
});

test("on a phone: framed stages, touch orbit, and vertical swipes still scroll @webgl", async ({
  browser,
}) => {
  const context = await newContext(browser, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await openRover(page);
  for (const p of STAGES) {
    await roverScroll(page, p);
    expect(await roverState(page), `progress ${p}`).toMatchObject({
      framed: true,
      textFits: true,
      overflow: false,
    });
  }
  expect((await roverState(page)).worldError).toBe(0);

  const point = await roverHitPoint(page);
  expect(point).not.toBeNull();
  await touchDrag(page, point, 64, 0);
  expect((await roverState(page)).view.yaw).not.toBe(0);

  await roverScroll(page, 0.5);
  const start = (await roverHitPoint(page)) ?? { x: 250, y: 650 };
  const before = await page.evaluate(() => scrollY);
  await touchDrag(page, start, 0, -120);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await context.close();
});

for (const [width, height] of [
  [320, 568],
  [844, 390],
  [1024, 768],
]) {
  test(`every stage is framed at ${width}×${height} @webgl`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openRover(page);
    for (const p of STAGES) {
      await roverScroll(page, p);
      expect(await roverState(page), `progress ${p}`).toMatchObject({
        framed: true,
        textFits: true,
        overflow: false,
      });
    }
  });
}

test("with reduced motion the story is a readable transcript @webgl", async ({
  browser,
}) => {
  const context = await newContext(browser, {
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await openRover(page);
  expect((await roverState(page)).worldError).toBe(0);
  await expect(page.locator(".story-transcript")).toBeVisible();
  await expect(page.locator(".story-transcript section")).toHaveCount(4);
  await context.close();
});

test("when the model can't load, the transcript is shown @webgl", async ({
  browser,
}) => {
  const context = await newContext(browser);
  const page = await context.newPage();
  await page.route(/\.glb(\?|$)/, (r) => r.abort());
  await page.goto(urlFor("program-01"));
  await page.waitForSelector(".rover-unavailable");
  await expect(page.locator(".story-transcript")).toBeVisible();
  await context.close();
});

test("the assembled rover matches the Blender export exactly @webgl", async ({
  page,
}) => {
  await openRover(page);
  const state = await page.evaluate(() => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    e.model.apply(1);
    let error = 0;
    e.model.root.traverse((o) => {
      const original = e.model.originalWorld.get(o.uuid);
      if (original)
        o.matrixWorld.elements.forEach(
          (v, i) =>
            (error = Math.max(error, Math.abs(v - original.elements[i]))),
        );
    });
    e.invalidate();
    return { error, meshes: e.model.stats.meshObjects };
  });
  expect(state).toEqual({ error: 0, meshes: 399 });
});
