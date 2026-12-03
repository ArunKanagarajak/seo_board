# SEO Board

**Full product reference:** [PRODUCT.md](PRODUCT.md) (architecture, tenancy, credentials, onboarding, APIs, deploy).

Multi-tenant SEO operations board with **autonomous agents** that audit a connected site, create Team Tasks from findings, and optionally browse the live site for proof. Each company gets an organization, one or more sites, and connects **Google Search Console**, **GA4**, and optionally **Clarity**. Humans tick **Addressed** when they believe a fix is live; the API verifies with connected tools (+ Anthropic) before **Verified**. Failed claims uncheck automatically. Open **Agents** (`agents.html`) to run `seo-daily` / PSI / outreach-draft waves.

## Stack

| Layer | Tech |
|-------|------|
| UI | Static HTML/JS on Cloudflare Pages |
| API | Express on Render (`server/`) |
| Data / Auth / Vault | Supabase |
| Verify | Live HTTP + GSC + GA4 + Clarity + Anthropic |

## Quick setup

1. **Supabase** — run migrations in `supabase/migrations/` (empty platform; no seeded customer).
2. **Render** — deploy `seo-board-api` from `render.yaml`. Copy env from `server/.env.example`.
3. **Cloudflare Pages** — set project name `seo-board`, set `assets/app-config.js` (or inject `window.GB_CONFIG`) with your Supabase anon URL/key and `apiBase` pointing at Render.
4. **Google OAuth** — Web client; redirect URI = `https://YOUR_API_HOST/api/oauth/google/callback`.
5. **First company** — sign in as platform admin (`admin.html`) → create company + site → **Connect Google** on the board.
6. **Clarity (optional)** — `POST /api/sites/current/clarity` with `{ "url": "https://…/latest" }` as org admin.

### Team login (optional)

Set **both** `TEAM_USERNAME` and `TEAM_PASSWORD` on the API. If either is missing, team login is disabled (Supabase Auth only).

### Single-tenant shortcuts

Only when you truly host one company on the deploy:

```
ALLOW_GLOBAL_GA4=1
GA4_PROPERTY_ID=properties/…
ALLOW_GLOBAL_CLARITY=1
CLARITY_URL=https://…
DEFAULT_ORG_ID=…
DEFAULT_SITE_ID=…
```

## Addressed → Verified

1. User ticks **Addressed** on a row (SEO Work, Report Easy Wins, KPIs, Tasks, …).
2. API loads claim context + live probes for **that site’s** connectors.
3. Hard fail (e.g. live HTTP still 404) → **Verify failed**, checkbox clears.
4. Hard pass or LLM confirms from live evidence → **Verified**.
5. Inconclusive live evidence → **Verify failed** (never trust the human tick alone for audit/fix claims).

## Product rules

See [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md) for roles, org isolation, and sync rules.

## Scripts

```bash
npm start                 # API on :8787
npm run test:product      # unit tests
npm run deploy:cf         # Cloudflare Pages bundle
```

Sample GitHub Actions YAMLs (Pages deploy, PSI, refresh) are in `docs/github-workflows/`. Copy them to `.github/workflows/` after granting the `workflow` OAuth scope on the pushing account.

## Demo data

`data/*.json` ships as tiny **example.com** fixtures so the UI renders offline. Replace by connecting tools and running sync / `POST /api/jobs/import-overview` with `siteId` + `organizationId`.

## License

Private / your terms. Do not commit `.env`, Google client secrets, or customer exports.
