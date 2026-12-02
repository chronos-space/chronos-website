# Going live

What an admin does, once, to turn on previews and production deploys. Until
then, both workflows skip themselves and cost nothing.

## 1. Cloudflare

1. Create (or pick) the Cloudflare account that will own the site. Decide who
   owns it (refactor plan, decision 5).
2. **My Profile > API Tokens > Create Token**, template **Edit Cloudflare
   Workers**, limited to that account. Nothing else.
3. Note the **Account ID** (Workers & Pages overview, right-hand side).

## 2. GitHub (repo Settings > Secrets and variables > Actions)

| Kind     | Name                    | Value                                   |
| -------- | ----------------------- | --------------------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`  | the token from step 1.2                 |
| Secret   | `CLOUDFLARE_ACCOUNT_ID` | the account ID                          |
| Variable | `CLOUDFLARE_PREVIEWS`   | `on`: every pull request gets a preview |
| Variable | `PRODUCTION_DEPLOY`     | `on`: approved merges to `main` deploy  |

Turn previews on first and check one. Turn production on when the domain is
ready.

## 3. Domain

In Cloudflare, add the domain to the account, then **Workers & Pages >
chronos-website > Settings > Domains & Routes > Add custom domain**.
Leave "Block AI bots" as decided (refactor plan, decision 3).

## 4. Once the domain serves HTTPS

Add `Strict-Transport-Security: max-age=31536000; includeSubDomains` to the
`/*` rule in `public/_headers`, in its own pull request.

## 5. After launch

- Add the site to Google Search Console and Bing Webmaster Tools, and submit
  `https://<domain>/sitemap-index.xml`.
- Check a page with Google's Rich Results Test and a link preview (paste a
  page link into WhatsApp or LinkedIn).

## Decisions still open

From the refactor plan, section 14. The site works without them, but these
need an owner:

1. **Domain and official name.** Set `SITE_URL`. Today the site says
   "Chronos", "CHRONOS LAB" and "Chronos lab": pick one and use it everywhere,
   including LinkedIn and Google Business Profile. Structured data uses
   "Chronos" with "CHRONOS LAB" as the alternate name.
2. **Public contact facts** (address or city, email, phone, social profiles).
   Showing them is a UI change; once shown, add them to `ORGANIZATION` in
   `src/data/seo.js` so structured data and `llms.txt` carry them.
3. **AI crawler policy:** `AI_CRAWLER_POLICY` in `src/data/robots.js`.
   Currently "allow-all" (option A). If the DNS is on Cloudflare, also check
   its "Block AI bots" setting matches.
4. **The logo file.** It is a 640 KB PNG; the budget is 15 KB. An SVG from the
   original artwork would meet it. A lossless WebP (77 KB) looks the same but
   differs from today's rendering by up to 0.9% of a screenshot's pixels, over
   the 0.1% allowed for encoding-only changes: it's on the branch
   `refactor/extra-logo-webp` for the owners to approve or skip.
