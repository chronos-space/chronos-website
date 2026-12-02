// robots.txt: see src/data/robots.js for the AI crawler policy.
import { robotsTxt } from "../data/robots.js";

export function GET({ site }) {
  return new Response(
    robotsTxt({ site, preview: process.env.SITE_ENV === "preview" }),
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
}
