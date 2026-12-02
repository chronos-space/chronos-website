// Serve chronos-website explicitly on port 8001; install Playwright in ../.qa.
const { chromium } = require("../../.qa/node_modules/playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const base = process.env.SITE_TEST_URL || "http://localhost:8001/",
  out = path.resolve(__dirname, "../../.qa/results/site");
fs.mkdirSync(out, { recursive: true });
const routes = [
  "home",
  "programs",
  "programs/02",
  "programs/03",
  "programs/04",
  "programs/05",
  "projects",
  "projects/sign-language",
  "space",
  "services",
  "about",
  "contact",
];
async function go(page, route) {
  await page.goto(base + "#" + route);
  await page.waitForFunction(() => !!document.querySelector(".lab-page"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
}
async function layout(page) {
  return page.evaluate(() => {
    const footer = document.querySelector(".footer").getBoundingClientRect(),
      h = document.querySelector("h1"),
      range = document.createRange();
    range.selectNodeContents(h);
    return {
      route: location.hash,
      width: innerWidth,
      height: innerHeight,
      h1: h.innerText,
      overflow: document.documentElement.scrollWidth > innerWidth,
      headingFits: [...range.getClientRects()].every(
        (r) => r.left >= 0 && r.right <= innerWidth + 1,
      ),
      footerIsLast:
        Math.abs(
          footer.bottom + scrollY - document.documentElement.scrollHeight,
        ) < 2,
      startsAtTop: scrollY === 0,
      canvases: document.querySelectorAll("canvas").length,
    };
  });
}
async function revealAll(page) {
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += 650) {
      window.scrollTo({ top: y, behavior: "instant" });
      await delay(30);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(700);
}
let browser;
(async () => {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    }),
    errors = [],
    checks = {},
    layouts = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const route of routes) {
    await go(page, route);
    const r = await layout(page);
    assert(
      !r.overflow && r.headingFits && r.footerIsLast && r.startsAtTop,
      JSON.stringify(r),
    );
    layouts.push(r);
    if (!route.includes("/")) {
      await revealAll(page);
      await page.screenshot({
        path: path.join(out, route + "-desktop.png"),
        fullPage: true,
      });
    }
  }
  await go(page, "programs");
  assert.equal(await page.locator(".lab-program").count(), 5);
  await page.locator(".lab-program").nth(3).locator("summary").click();
  assert(
    (await page.locator(".lab-program").nth(3).getAttribute("open")) !== null,
  );
  await page
    .locator(".lab-program")
    .nth(3)
    .getByRole("link", { name: "Explore this program" })
    .click();
  await page.waitForURL("**/#programs/04");
  assert((await page.locator("h1").innerText()).includes("CAPACITY"));
  await page.goBack();
  await page.waitForURL("**/#programs");
  await page.goForward();
  await page.waitForURL("**/#programs/04");
  await page.reload();
  assert.equal(await page.evaluate(() => scrollY), 0);
  checks.programDetailsAndHistory = true;
  await go(page, "space");
  await page.locator('[data-filter="Electronics"]').click();
  assert.equal(await page.locator(".lab-equipment:visible").count(), 2);
  assert.equal(
    await page
      .locator('[data-filter="Electronics"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.selectOption("#access-kind", "Equipment access");
  await page.fill("#access-date", "2027-01-15");
  await page.locator("#access-preview").click();
  assert(
    (await page.locator("#access-result").innerText()).includes(
      "No reservation has been made",
    ),
  );
  checks.equipmentFilterAndNonOperationalRequest = true;
  await go(page, "services");
  await page.locator(".lab-service-list summary").first().click();
  assert(
    (await page
      .locator(".lab-service-list details")
      .first()
      .getAttribute("open")) !== null,
  );
  checks.servicePreviews = true;
  await go(page, "about");
  assert.equal(await page.locator(".lab-people article").count(), 9);
  await page.locator('[data-jump="people"]').click();
  await page.waitForFunction(
    () => document.querySelector("#people").getBoundingClientRect().y < 150,
    { timeout: 4000 },
  );
  assert.equal(await page.locator(".lab-people a").count(), 0);
  checks.teamAndChapterLinks = true;
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await go(page, "contact");
  await page.fill("#name", "Browser QA");
  await page.fill("#email", "qa@example.com");
  await page.fill("#message", "Test inquiry, not sent.");
  await page.getByRole("button", { name: "Copy inquiry" }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("#toast")
        .textContent.includes("No message was sent") &&
      getComputedStyle(document.querySelector("#toast")).visibility ===
        "visible",
  );
  assert(
    (await page.locator("#toast").innerText()).includes("No message was sent"),
  );
  assert(
    (await page.evaluate(() => navigator.clipboard.readText())).includes(
      "Test inquiry",
    ),
  );
  checks.copyOnlyContactForm = true;
  await go(page, "home");
  const canvas = page.locator("#hero-canvas canvas");
  await canvas.waitFor();
  await page.locator('[data-pose="reach"]').click();
  assert.equal(
    await page.locator('[data-pose="reach"]').getAttribute("aria-pressed"),
    "true",
  );
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  checks.existing3DAndPoseControls = true;
  for (const size of [
    [390, 844],
    [320, 568],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    for (const route of routes) {
      await go(page, route);
      const r = await layout(page);
      assert(!r.overflow && r.headingFits && r.footerIsLast, JSON.stringify(r));
      layouts.push(r);
      if (size[0] === 390 && !route.includes("/")) {
        await revealAll(page);
        await page.screenshot({
          path: path.join(out, route + "-mobile.png"),
          fullPage: true,
        });
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, "home");
  await page.locator("#menu-toggle").click();
  assert.equal(
    await page.locator("#menu-toggle").getAttribute("aria-expanded"),
    "true",
  );
  await page.locator('#nav a[href="#services"]').click();
  await page.waitForURL("**/#services");
  assert.equal(
    await page.locator("#menu-toggle").getAttribute("aria-expanded"),
    "false",
  );
  checks.mobileNavigation = true;
  const reduced = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await go(reduced, "about");
  assert.equal(await reduced.locator(".lab-reveal-ready").count(), 0);
  assert.equal(await reduced.locator(".lab-portrait").count(), 9);
  await reduced.close();
  checks.reducedMotion = true;
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(base + "#programs/01");
  await page.waitForFunction(
    () => document.querySelector(".rover-narrative")?.roverExperience?.loaded,
  );
  await page.evaluate(() => document.fonts.ready);
  const roverComparisons = {};
  for (const [name, progress] of [
    ["hero", 0],
    ["motion", 0.53],
    ["final", 0.95],
  ]) {
    await page.evaluate((progress) => {
      const e = document.querySelector(".rover-narrative").roverExperience;
      window.scrollTo({
        top:
          scrollY +
          e.section.getBoundingClientRect().top -
          e.top +
          e.travel * progress,
        behavior: "instant",
      });
    }, progress);
    await page.waitForTimeout(200);
    const file = path.resolve(__dirname, `../../.qa/rover-after-${name}.png`);
    await page.screenshot({
      path: file,
      mask: [page.locator(".header"), page.locator(".footer")],
      maskColor: "#08151e",
    });
    const original = path.resolve(
      __dirname,
      `../../.qa/rover-before-${name}.png`,
    );
    const metadata = await page.evaluate(() => {
      const e = document.querySelector(".rover-narrative").roverExperience;
      return {
        elements: [
          ".rover-world",
          ...Array.from({ length: 5 }, (_, i) => ".story-caption-" + i),
        ].map((selector) => {
          const el = document.querySelector(selector),
            c = getComputedStyle(el);
          return {
            selector,
            rect: el.getBoundingClientRect().toJSON(),
            color: c.color,
            background: c.background,
            font: c.font,
            opacity: c.opacity,
          };
        }),
        camera: e.camera.matrixWorld.toArray(),
        projection: e.camera.projectionMatrix.toArray(),
        parts: e.model.parts.map((p) => p.group.matrixWorld.toArray()),
      };
    });
    const expected = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, `../../.qa/rover-before-${name}.json`),
        "utf8",
      ),
    );
    assert.deepEqual(
      metadata,
      expected,
      `Rover styles or transforms differ: ${name}`,
    );
    const script =
      "from PIL import Image,ImageChops,ImageStat;import json,sys; a=Image.open(sys.argv[1]).convert('RGB');b=Image.open(sys.argv[2]).convert('RGB');d=ImageChops.difference(a,b);print(json.dumps({'meanError':sum(ImageStat.Stat(d).mean)/3,'changedFraction':sum(p!=(0,0,0) for p in d.getdata())/(a.width*a.height)}))";
    const difference = JSON.parse(
      require("node:child_process").execFileSync(
        "python",
        ["-c", script, original, file],
        { encoding: "utf8" },
      ),
    );
    assert(
      difference.meanError < 0.1 && difference.changedFraction < 0.002,
      `Rover visual change: ${name} ${JSON.stringify(difference)}`,
    );
    roverComparisons[name] = { exactStylesAndTransforms: true, ...difference };
  }
  assert.equal(await page.locator("body.lab-site").count(), 0);
  assert.deepEqual(errors, []);
  checks.roverReferenceVisualComparison = roverComparisons;
  const report = {
    passed: true,
    checks,
    layouts,
    consoleErrors: errors,
    notes: [
      "Screenshots rendered in Chrome; media placeholders remain explicit.",
      "Rover visual comparison renders the reference with the new scoped stylesheet absent versus present. The shared header/footer are intentionally excluded from reference comparisons. Exact rover-content layout, colors, fonts, camera, and component matrices are compared. Screenshot tolerance allows only tiny rasterization differences; original rover files are separately hash-checked.",
      "No actual email, reservation, or availability integration is connected.",
    ],
  };
  fs.writeFileSync(
    path.join(out, "browser-results.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({ passed: true, checks, errors }));
  await browser.close();
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
