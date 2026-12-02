const { chromium } = require("../../.qa/node_modules/playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      }),
      page = await context.newPage(),
      base = process.env.SITE_TEST_URL || "http://localhost:8001/";
    await page.goto(base + "#home");
    await page.locator("#menu-toggle").tap();
    await page.locator('#nav a[href="#contact"]').tap();
    await page.waitForURL("**/#contact");
    assert.equal(
      await page.locator("#menu-toggle").getAttribute("aria-expanded"),
      "false",
    );
    await page.goto(base + "#space");
    await page.locator('[data-filter="Robotics"]').tap();
    assert.equal(await page.locator(".lab-equipment:visible").count(), 1);
    await page.goto(base + "#home");
    await page.locator("#hero-canvas canvas").waitFor();
    const canvas = await page.locator("#hero-canvas canvas").boundingBox(),
      session = await context.newCDPSession(page),
      x = 190,
      y = Math.min(720, canvas.y + 120),
      start = await page.evaluate(() => scrollY);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y - i * 15 }],
      });
      await page.waitForTimeout(16);
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForTimeout(200);
    assert((await page.evaluate(() => scrollY)) > start);
    const result = {
      passed: true,
      mobileContactNavigation: true,
      tapEquipmentFilter: true,
      verticalScrollOverExisting3D: true,
      viewport: [390, 844],
      touchEmulation: true,
    };
    fs.mkdirSync(".qa/results/site", { recursive: true });
    fs.writeFileSync(
      ".qa/results/site/touch-results.json",
      JSON.stringify(result, null, 2),
    );
    console.log(result);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
