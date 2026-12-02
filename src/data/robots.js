// robots.txt, including the policy for AI crawlers (refactor plan, decision 3).
//
//   "allow-all"   A. No AI rules: most visibility; content may be used for
//                    training.
//   "search-only" B. AI search engines may crawl and cite the site; crawlers
//                    that collect training data may not.
//   "block-all"   C. No AI crawlers at all: little or no AI citation.
//
// User-triggered fetchers (ChatGPT-User, Perplexity-User) may ignore
// robots.txt whatever is chosen. Google AI Overviews follow Googlebot.
export const AI_CRAWLER_POLICY = "allow-all";

const AI_SEARCH = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"];
const AI_TRAINING = ["GPTBot", "ClaudeBot", "Google-Extended"];

const group = (agents, rule) => [
  ...agents.map((a) => `User-agent: ${a}`),
  rule,
  "",
];

/**
 * @param {object} options
 * @param {URL} options.site the site's base URL
 * @param {boolean} [options.preview] previews are closed to all crawlers
 * @param {string} [options.policy] one of the policies above
 */
export function robotsTxt({
  site,
  preview = false,
  policy = AI_CRAWLER_POLICY,
}) {
  if (preview) return "User-agent: *\nDisallow: /\n";
  const lines = [];
  if (policy === "search-only")
    lines.push(
      ...group(AI_SEARCH, "Allow: /"),
      ...group(AI_TRAINING, "Disallow: /"),
    );
  else if (policy === "block-all")
    lines.push(...group([...AI_SEARCH, ...AI_TRAINING], "Disallow: /"));
  else if (policy !== "allow-all")
    throw new Error(`Unknown AI crawler policy: ${policy}`);
  lines.push(
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${new URL("sitemap-index.xml", site)}`,
  );
  return `${lines.join("\n")}\n`;
}
