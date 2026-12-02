// Astro: a static site (plain HTML, CSS and JS in dist/), served by Cloudflare.
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

// The production address. Deploys must set SITE_URL (see docs/GO-LIVE.md);
// local and CI builds use the test server's address.
const site = process.env.SITE_URL || "http://127.0.0.1:4173";

export default defineConfig({
  site,
  output: "static",
  integrations: [sitemap({ filter: (page) => !page.includes("/404") })],
  trailingSlash: "always",
  build: {
    format: "directory",
    // Keep stylesheets as files, like the original site.
    inlineStylesheets: "never",
  },
  // Keep the markup's whitespace as written: collapsing it can move inline
  // elements by a pixel, and the visual tests require identical pages.
  compressHTML: false,
});
