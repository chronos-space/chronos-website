// scripts/indexnow.mjs: the notice the production deploy sends to the
// IndexNow search engines (Bing and others) after each release.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { findKey, payload, sitemapUrls } from "../../scripts/indexnow.mjs";

test("public/ holds exactly one IndexNow key file, named after its content", () => {
  const key = findKey();
  assert.match(key, /^[0-9a-f]{32}$/);
  const file = path.resolve(import.meta.dirname, "../../public", `${key}.txt`);
  assert.equal(fs.readFileSync(file, "utf8"), key);
});

test("the notice names the site, the key file and only the site's pages", () => {
  const body = payload("https://chronosleb.com", "abc", [
    "https://chronosleb.com/",
    "https://chronosleb.com/about/",
    "https://example.com/elsewhere/",
  ]);
  assert.deepEqual(body, {
    host: "chronosleb.com",
    key: "abc",
    keyLocation: "https://chronosleb.com/abc.txt",
    urlList: ["https://chronosleb.com/", "https://chronosleb.com/about/"],
  });
});

test("the page list comes from the sitemap index and each sitemap it lists", () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "indexnow-"));
  fs.writeFileSync(
    path.join(dist, "sitemap-index.xml"),
    "<sitemapindex><sitemap><loc>https://chronosleb.com/sitemap-0.xml</loc></sitemap></sitemapindex>",
  );
  fs.writeFileSync(
    path.join(dist, "sitemap-0.xml"),
    "<urlset><url><loc>https://chronosleb.com/</loc></url><url><loc>https://chronosleb.com/contact/</loc></url></urlset>",
  );
  assert.deepEqual(sitemapUrls(dist), [
    "https://chronosleb.com/",
    "https://chronosleb.com/contact/",
  ]);
  fs.rmSync(dist, { recursive: true });
});
