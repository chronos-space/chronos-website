import test from "node:test";
import assert from "node:assert/strict";
import { robotsTxt } from "../../src/data/robots.js";

const site = new URL("https://chronos.example/");

test("allow-all has no AI rules and points to the sitemap", () => {
  const txt = robotsTxt({ site, policy: "allow-all" });
  assert.equal(
    txt,
    "User-agent: *\nAllow: /\n\nSitemap: https://chronos.example/sitemap-index.xml\n",
  );
});

test("search-only lets AI search in and keeps training crawlers out", () => {
  const txt = robotsTxt({ site, policy: "search-only" });
  for (const bot of ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"])
    assert.match(
      txt,
      new RegExp(`User-agent: ${bot}\\n(User-agent: .+\\n)*Allow: /`),
    );
  for (const bot of ["GPTBot", "ClaudeBot", "Google-Extended"])
    assert.match(
      txt,
      new RegExp(`User-agent: ${bot}\\n(User-agent: .+\\n)*Disallow: /`),
    );
});

test("block-all keeps every AI crawler out, but not search engines", () => {
  const txt = robotsTxt({ site, policy: "block-all" });
  assert.match(txt, /User-agent: GPTBot/);
  assert.match(txt, /Disallow: \//);
  assert.match(txt, /User-agent: \*\nAllow: \//);
});

test("previews are closed to every crawler", () => {
  assert.equal(
    robotsTxt({ site, preview: true }),
    "User-agent: *\nDisallow: /\n",
  );
});

test("an unknown policy is an error", () => {
  assert.throws(() => robotsTxt({ site, policy: "maybe" }));
});
