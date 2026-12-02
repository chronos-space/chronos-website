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

## 4. After launch

- Add the site to Google Search Console and Bing Webmaster Tools, and submit
  `https://<domain>/sitemap-index.xml`.
- Check a page with Google's Rich Results Test and a link preview (paste a
  page link into WhatsApp or LinkedIn).
