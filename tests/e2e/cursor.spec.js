// The lock-on cursor (src/scripts/redesign/cursor.js): with a
// mouse it replaces the system pointer instead of drawing over it, frames
// what can be clicked, and steps aside over text fields.
import { expect, go, test } from "./helpers.js";

const cursorOf = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).cursor);

test("the lock-on cursor replaces the pointer and frames what it's on", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await go(page, "home");
  const root = page.locator("html");
  const lock = page.locator(".lock");
  const box = page.locator(".lock-box");

  // The cursor loads after the page is up (chrome.js). Until the mouse
  // moves, the system pointer is left alone.
  await lock.waitFor({ state: "attached" });
  await expect(root).not.toHaveAttribute("data-cursor", "on");

  const theme = page.locator("#mode");
  await theme.hover();
  await expect(root).toHaveAttribute("data-cursor", "on");
  await expect(lock).toHaveAttribute("data-show", "on");
  await expect(box).toHaveAttribute("data-lock", "on");
  await expect(page.locator(".lock-tag")).toHaveText("Theme");

  // One cursor, not two: the system pointer is hidden while it's drawn.
  expect(await cursorOf(theme)).toBe("none");
  expect(await cursorOf(page.locator("body"))).toBe("none");

  // The brackets are drawn 2px thick, and spring out to frame the button
  // with a 7px gap.
  expect(
    await page
      .locator(".lock-box i")
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopWidth),
  ).toBe("2px");
  const target = await theme.boundingBox();
  await expect
    .poll(async () => {
      const b = await box.boundingBox();
      return Math.max(
        Math.abs(b.x - (target.x - 7)),
        Math.abs(b.y - (target.y - 7)),
        Math.abs(b.width - (target.width + 14)),
        Math.abs(b.height - (target.height + 14)),
      );
    })
    .toBeLessThan(1.5);

  // The navbar is at the top of the screen: its tag goes under the brackets,
  // where it can be seen, not above them.
  const label = await page.locator(".lock-tag").boundingBox();
  expect(label.y).toBeGreaterThanOrEqual(0);

  // Over a text field the caret takes over and the brackets step aside.
  const field = page.locator("#contact textarea");
  await field.scrollIntoViewIfNeeded();
  await field.hover();
  await expect(lock).toHaveAttribute("data-show", "off");
  expect(await cursorOf(field)).toBe("text");
});

test("the lock-on cursor turns white on the red footer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await go(page, "contact");
  const lock = page.locator(".lock");
  await lock.waitFor({ state: "attached" });
  // The footer is a curtain: at the end of the page, nothing covers it.
  await page.evaluate(() =>
    scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  const footer = page.locator("footer.curtain");
  await expect
    .poll(() =>
      page.evaluate(() =>
        document
          .querySelector("footer.curtain")
          .contains(
            document.elementFromPoint(innerWidth / 2, innerHeight - 20),
          ),
      ),
    )
    .toBe(true);
  const link = footer.locator("a[href]").first();
  await link.hover();
  await expect(page.locator(".lock-box")).toHaveAttribute("data-lock", "on");
  // Drawn on the red, the brackets and tag are white, not the page's red.
  await expect
    .poll(() =>
      lock.evaluate((el) => el.style.getPropertyValue("--lock-accent")),
    )
    .toBe("#fff");
});

test("the lock-on cursor's tag says what a click will do next", async ({
  page,
}) => {
  // A tall window: an opened tile's details then fit under it, so opening
  // it doesn't scroll the page (tiles.js scrolls only when the details
  // would be out of view), which would move what's under a still pointer.
  // The tag has to change under a pointer that's still on the tile.
  await page.setViewportSize({ width: 1440, height: 1300 });
  await go(page, "services");
  await page.locator(".lock").waitFor({ state: "attached" });
  const tile = page.locator(".svc-tile").first();
  // The tile just under the navbar, where opening it would bring it anyway.
  await tile.evaluate((el) => {
    const bar = document.querySelector(".bar")?.offsetHeight ?? 0;
    scrollTo({
      top: el.getBoundingClientRect().top + scrollY - bar - 16,
      behavior: "instant",
    });
  });
  // Until the page has stopped moving (a glide, pictures still settling).
  await expect
    .poll(async () => {
      const before = await page.evaluate(() => scrollY);
      await page.waitForTimeout(250);
      return (await page.evaluate(() => scrollY)) === before;
    })
    .toBe(true);
  // The mouse goes to the tile and clicks it by its place on the screen, not
  // with tile.hover() or tile.click(): those first scroll the tile "into
  // view" (here by the navbar's 72px scroll padding), and on a slow machine
  // that scroll was still moving the page when the click landed (CI,
  // 14 Dec).
  const at = await tile.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(at.x, at.y, { steps: 4 });
  const tag = page.locator(".lock-tag");
  await expect(tag).toHaveText("Show");
  const scrolled = await page.evaluate(() => scrollY);
  await page.mouse.click(at.x, at.y);
  await expect(tile).toHaveAttribute("aria-expanded", "true");
  // At most a rounding pixel or two.
  expect(
    Math.abs((await page.evaluate(() => scrollY)) - scrolled),
  ).toBeLessThanOrEqual(4);
  await expect(tag).toHaveText("Close");
});
