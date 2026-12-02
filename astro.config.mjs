// Astro: a static site (plain HTML, CSS and JS in dist/), served by Cloudflare.
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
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
