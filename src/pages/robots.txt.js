// robots.txt. Previews are closed to crawlers; production points them at the
// sitemap.
export function GET({ site }) {
  const lines =
    process.env.SITE_ENV === "preview"
      ? ["User-agent: *", "Disallow: /"]
      : [
          "User-agent: *",
          "Allow: /",
          "",
          `Sitemap: ${new URL("sitemap-index.xml", site)}`,
        ];
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
