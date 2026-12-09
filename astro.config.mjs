// Astro: a static site (plain HTML, CSS and JS in dist/), served by Cloudflare.
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { contentDate } from "./scripts/content-dates.mjs";
import { ROUTES } from "./src/data/routes.js";

// Pages kept out of search (routes.js) stay out of the sitemap too, and so
// out of IndexNow's notices, which read it.
const hidden = new Set(ROUTES.filter((r) => r.noindex).map((r) => r.path));

// The production address. Deploys must set SITE_URL (see docs/GO-LIVE.md);
// local and CI builds use the test server's address.
const site = process.env.SITE_URL || "http://127.0.0.1:4173";

export default defineConfig({
  site,
  output: "static",
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes("/404") && !hidden.has(new URL(page).pathname),
      // Each page's <lastmod>: when its content last changed (see the script).
      serialize(item) {
        const lastmod = contentDate(new URL(item.url).pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  trailingSlash: "always",
  build: {
    format: "directory",
    // Keep stylesheets as files, like the original site.
    inlineStylesheets: "never",
  },
});
