const { chromium } = require("../../.qa/node_modules/playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const base = process.env.SITE_TEST_URL || "http://localhost:8001/";
async function chrome(page) {
  return page.evaluate(() => {
    const style = (selector) => {
      const e = document.querySelector(selector),
        s = getComputedStyle(e);
      return {
        background: s.background,
        color: s.color,
        border: s.border,
        padding: s.padding,
        font: s.font,
        borderRadius: s.borderRadius,
      };
    };
    return {
      header: style(".header"),
      nav: style("#nav"),
      cta: style(".nav-cta"),
      footer: style(".footer"),
      footerText: style(".footer p"),
      footerLinks: style(".footer-links"),
      footerBottom: style(".footer-bottom"),
      logo: document.querySelector(".header .brand-logo").getAttribute("src"),
      links: [...document.querySelectorAll("#nav a")].map((a) => [
        a.textContent,
        a.getAttribute("href"),
      ]),
    };
  });
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage(),
      errors = [],
      sizes = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    for (const [width, height] of [
      [1440, 1000],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(base + "#home");
      await page.evaluate(() => document.fonts.ready);
      const expected = await chrome(page);
      await page.goto(base + "#programs/01");
      await page.waitForFunction(
        () =>
          document.querySelector(".rover-narrative")?.roverExperience?.loaded,
      );
      assert.deepEqual(await chrome(page), expected);
      assert.equal(await page.locator("#site-contact-nav").count(), 1);
      assert.equal(await page.locator("body.lab-site").count(), 0);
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
      assert.equal(state.error, 0);
      assert.equal(state.meshes, 399);
      if (width === 390) {
        await page.locator("#menu-toggle").click();
        assert(await page.locator("#site-contact-nav").isVisible());
        assert.equal(
          await page
            .locator("#nav")
            .evaluate((e) => getComputedStyle(e).backgroundColor),
          "rgb(8, 21, 30)",
        );
        await page.locator("#site-contact-nav").click();
        await page.waitForURL("**/#contact");
        assert.equal(
          await page.locator("#menu-toggle").getAttribute("aria-expanded"),
          "false",
        );
      }
      sizes.push({
        width,
        height,
        sharedChromeMatches: true,
        contactLinkPresent: true,
        roverOriginalFinalTransforms: true,
      });
    }
    assert.deepEqual(errors, []);
    const result = { passed: true, sizes, consoleErrors: errors };
    fs.mkdirSync(".qa/results/site", { recursive: true });
    fs.writeFileSync(
      ".qa/results/site/shared-chrome-results.json",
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
