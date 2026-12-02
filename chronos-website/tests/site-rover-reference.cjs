const { chromium } = require("../../.qa/node_modules/playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true }),
    p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.route("**/laboratory.css", (r) =>
    r.fulfill({ contentType: "text/css", body: "" }),
  );
  await p.goto(
    (process.env.SITE_TEST_URL || "http://localhost:8001/") + "#programs/01",
  );
  await p.waitForFunction(
    () => document.querySelector(".rover-narrative")?.roverExperience?.loaded,
  );
  await p.evaluate(() => document.fonts.ready);
  for (const [name, progress] of [
    ["hero", 0],
    ["motion", 0.53],
    ["final", 0.95],
  ]) {
    await p.evaluate((progress) => {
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
    await p.waitForTimeout(200);
    await p.screenshot({
      mask: [p.locator(".header"), p.locator(".footer")],
      maskColor: "#08151e",
      path: `.qa/rover-before-${name}.png`,
    });
    const metadata = await p.evaluate(() => {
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
    fs.writeFileSync(`.qa/rover-before-${name}.json`, JSON.stringify(metadata));
  }
  await b.close();
})();
