// From workspace root: npm install --prefix .qa playwright
// Serve chronos-website on port 8000, then node chronos-website/tests/chronos-browser.cjs
const { chromium } = require("../../.qa/node_modules/playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const out = path.resolve(__dirname, "../../.qa/results/rover");
fs.mkdirSync(out, { recursive: true });
const url =
  (process.env.SITE_TEST_URL || "http://localhost:8000/") + "#programs/01";
async function ready(page) {
  await page.waitForFunction(
    () => document.querySelector(".rover-narrative")?.roverExperience?.loaded,
    { timeout: 60000 },
  );
}
async function scroll(page, p) {
  await page.evaluate((p) => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    window.scrollTo({
      top:
        scrollY + e.section.getBoundingClientRect().top - e.top + e.travel * p,
      behavior: "instant",
    });
  }, p);
  await page.waitForTimeout(90);
}
async function snapshot(page) {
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
    const panel = e.panels[e.stage],
      r = panel.getBoundingClientRect();
    return {
      progress: e.progress,
      stage: e.stage,
      assembly: e.state.assembly,
      blueprint: e.state.blueprint,
      worldError,
      frustum: points.every(
        (p) =>
          p[0] >= -1.001 &&
          p[0] <= 1.001 &&
          p[1] >= -1.001 &&
          p[1] <= 1.001 &&
          p[2] >= -1 &&
          p[2] <= 1,
      ),
      activeText: panel.innerText,
      opacity: Number(panel.style.opacity),
      textFits:
        r.left >= 0 &&
        r.right <= innerWidth &&
        r.bottom < e.holder.getBoundingClientRect().bottom,
      overflow: document.documentElement.scrollWidth > innerWidth,
      stats: e.model.stats,
      drawCalls: e.renderer.info.render.calls,
      view: { ...e.view },
      inspection: e.inspectionEnabled,
    };
  });
}
async function hitPoint(page) {
  return page.evaluate(() => {
    const e = document.querySelector(".rover-narrative").roverExperience,
      r = e.holder.getBoundingClientRect(),
      s = e.cameraSlot;
    for (let y = s.top + 20; y < s.top + s.height - 20; y += 10)
      for (let x = s.left + 20; x < s.left + s.width - 20; x += 10) {
        const node = document.elementFromPoint(r.left + x, r.top + y);
        if (!e.overContent(node) && e.hit(r.left + x, r.top + y))
          return { x: r.left + x, y: r.top + y };
      }
    return null;
  });
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true }),
    errors = [],
    requests = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) requests.push(r.url());
  });
  await page.goto(url);
  await ready(page);
  const stages = [];
  for (const [chapter, p] of [0, 0.28, 0.53, 0.76, 0.95].entries()) {
    await scroll(page, p);
    const state = await snapshot(page);
    assert.equal(state.stage, chapter);
    assert.equal(state.opacity, 1);
    assert(state.frustum, `Clipped at ${p}`);
    assert(state.textFits);
    assert(!state.overflow);
    stages.push(state);
  }
  assert(stages.at(-1).worldError < 1e-12);
  assert(stages.at(-1).inspection);
  const pose = await page.evaluate(() => {
    const e = document.querySelector(".rover-narrative").roverExperience;
    return e.model.parts.map((p) => p.group.matrixWorld.toArray());
  });
  await scroll(page, 0.16);
  await scroll(page, 0.95);
  assert.deepEqual(
    await page.evaluate(() =>
      document
        .querySelector(".rover-narrative")
        .roverExperience.model.parts.map((p) => p.group.matrixWorld.toArray()),
    ),
    pose,
  );
  const point = await hitPoint(page);
  assert(point);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 70, point.y + 5, { steps: 8 });
  await page.mouse.up();
  assert((await snapshot(page)).view.yaw !== 0);
  await page.locator(".rover-canvas canvas").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("+");
  assert((await snapshot(page)).view.zoom > 1);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  assert((await snapshot(page)).frustum);
  await page.keyboard.press("0");
  assert.equal((await snapshot(page)).view.yaw, 0);
  await page.locator(".story-inspection summary").click();
  await page.selectOption(".story-inspection select", "controller");
  assert.equal(
    await page.locator(".story-selection strong").textContent(),
    "Microcontroller",
  );
  await page.locator(".story-selection button").click();
  await scroll(page, 0);
  await page.screenshot({ path: path.join(out, "chronos-rover-desktop.png") });
  await scroll(page, 0.16);
  await page.screenshot({ path: path.join(out, "chronos-rover-exploded.png") });
  for (const [name, progress] of [
    ["mechanical", 0.53],
    ["electronics", 0.76],
    ["final", 0.95],
  ]) {
    await scroll(page, progress);
    await page.screenshot({
      path: path.join(out, `chronos-rover-${name}.png`),
    });
  }
  await page.locator(".story-outcomes").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, "chronos-rover-outcomes.png") });
  await page.locator(".story-finale").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, "chronos-rover-cta.png") });
  await scroll(page, 0.72);
  assert(await page.locator('[data-rover-part="controller"]').isVisible());
  await page.locator('[data-rover-part="controller"]').click();
  assert.equal(
    await page.locator(".story-selection strong").textContent(),
    "Microcontroller",
  );
  await page.locator(".story-selection button").click();
  const frames = await page.evaluate(async () => {
    const e = document.querySelector(".rover-narrative").roverExperience,
      intervals = [];
    let last;
    for (let i = 0; i < 100; i++) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      if (last) intervals.push(now - last);
      last = now;
      window.scrollTo({
        top:
          scrollY +
          e.section.getBoundingClientRect().top -
          e.top +
          e.travel * (0.32 + i * 0.0048),
        behavior: "instant",
      });
    }
    intervals.sort((a, b) => a - b);
    return {
      medianFrameMs: intervals[Math.floor(intervals.length / 2)],
      p95FrameMs: intervals[Math.floor(intervals.length * 0.95)],
      averageFps:
        1000 / (intervals.reduce((a, b) => a + b, 0) / intervals.length),
      note: "Headless Chrome on this computer; not a physical-phone or cross-device benchmark.",
    };
  });
  await page.reload();
  await ready(page);
  assert((await snapshot(page)).progress === 0);
  const otherRoutes = {};
  for (const route of [
    "home",
    "programs",
    "programs/02",
    "services",
    "contact",
  ]) {
    await page.evaluate((route) => (location.hash = route), route);
    await page.waitForTimeout(150);
    otherRoutes[route] = await page.locator("#app").innerText();
    assert(otherRoutes[route].length > 50);
    assert.equal(await page.locator(".rover-canvas").count(), 0);
  }
  await page.locator('.nav a[href="#programs"]').click();
  await page.locator('a[href="#programs/01"]').click();
  await ready(page);
  await scroll(page, 0.95);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(200);
  assert((await page.evaluate(() => scrollY)) > before);
  const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    }),
    mp = await mobile.newPage();
  mp.on("pageerror", (e) => errors.push(String(e)));
  mp.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await mp.goto(url);
  await ready(mp);
  const mobileStages = [];
  for (const p of [0, 0.28, 0.53, 0.76, 0.95]) {
    await scroll(mp, p);
    const s = await snapshot(mp);
    assert(s.frustum);
    assert(s.textFits);
    assert(!s.overflow);
    mobileStages.push(s);
  }
  assert.equal(mobileStages.at(-1).worldError, 0);
  await mp.screenshot({ path: path.join(out, "chronos-rover-mobile.png") });
  const touch = await hitPoint(mp);
  assert(touch);
  const session = await mobile.newCDPSession(mp);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touch],
  });
  for (let i = 1; i <= 8; i++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: touch.x + 8 * i, y: touch.y }],
    });
    await mp.waitForTimeout(16);
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert((await snapshot(mp)).view.yaw !== 0);
  await scroll(mp, 0.5);
  const touch2 = (await hitPoint(mp)) || { x: 250, y: 650 },
    old = await mp.evaluate(() => scrollY);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touch2],
  });
  for (let i = 1; i <= 8; i++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: touch2.x, y: touch2.y - 15 * i }],
    });
    await mp.waitForTimeout(16);
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await mp.waitForTimeout(200);
  assert((await mp.evaluate(() => scrollY)) > old);
  const layouts = [];
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1024, 768],
  ]) {
    const lp = await browser.newPage({ viewport: { width, height } });
    await lp.goto(url);
    await ready(lp);
    const states = [];
    for (const progress of [0, 0.28, 0.53, 0.76, 0.95]) {
      await scroll(lp, progress);
      const s = await snapshot(lp);
      assert(s.frustum);
      assert(s.textFits);
      assert(!s.overflow);
      states.push({ stage: s.stage, framed: s.frustum, textFits: s.textFits });
    }
    layouts.push({ width, height, stages: states });
    await lp.close();
  }
  const reduced = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await reduced.goto(url);
  await ready(reduced);
  const reducedState = await snapshot(reduced);
  assert(reducedState.worldError === 0);
  assert(await reduced.locator(".story-transcript").isVisible());
  assert.equal(await reduced.locator(".story-transcript section").count(), 4);
  const failed = await browser.newPage();
  await failed.route("**/chronos_rover.glb", (r) => r.abort());
  await failed.goto(url);
  await failed.waitForSelector(".rover-unavailable");
  assert(await failed.locator(".story-transcript").isVisible());
  assert(requests.some((r) => r.includes("/chronos/chronos_rover.glb")));
  assert(!requests.some((r) => r.includes("perseverance")));
  assert.deepEqual(errors, []);
  const report = {
    passed: true,
    desktopStages: stages,
    mobileStages,
    additionalLayouts: layouts,
    performance: frames,
    checks: {
      exactFinalWorldTransforms: true,
      reverseScroll: true,
      allFiveStagesFramed: true,
      mouseOrbit: true,
      keyboardOrbitAndZoom: true,
      componentSelection: true,
      touchOrbit: true,
      verticalTouchScroll: true,
      wheelScroll: true,
      reducedMotion: true,
      loadFailureTranscript: true,
      refreshStartsAtHero: true,
      programNavigation: true,
      otherRoutes: Object.keys(otherRoutes),
      noPerseveranceRequest: true,
    },
    consoleErrors: errors,
  };
  fs.writeFileSync(
    path.join(out, "chronos-rover-browser-results.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({ passed: true, performance: frames, errors }));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
