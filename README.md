# SEO Board

**Autonomous SEO ops** — find issues, create work, check the live site, mark **Verified**.

Agents live inside the board (not a separate chat app): full **SEO department pool** crawls/audits → briefs/tasks → optional PR/CMS by autonomy → live prove. Full reference: [PRODUCT.md](PRODUCT.md). **Company pitch:** [docs/COMPANY-PITCH.md](docs/COMPANY-PITCH.md).

## What you get

| Capability | Where |
|------------|--------|
| Multi-tenant companies + sites | Admin → Connect Google (GSC / GA4) + optional Clarity |
| SEO Work, Tasks, PSI, Ask | Module pages + Express API |
| **Addressed → Verified** | Human claims a fix; API verifies with live tools before Verified |
| **Department agents** | [`agents.html`](agents.html) · `POST /api/agents/run` · org key vault · autonomy levels |

### Clone → run

1. Copy `server/.env.example` → `server/.env` and fill Supabase + Google OAuth (+ optional Anthropic/PSI).
2. Apply `supabase/migrations/` through `0007_agent_departments.sql`.
3. `npm install` · `npm run playwright:install` · `npm run bootstrap` · `npm start` (or `docker compose up`).
4. Point Pages/`assets/app-config.js` at the API → Admin create company → Connect Google → Agents → `dept-daily`.

Org admins can paste Anthropic / PSI / GitHub / CMS keys in the Agents UI (vault); host env is the fallback.

### Autonomy levels

`off` → `suggest` (default: issues/briefs) → `task` (Team Tasks) → `pr` (PR proposals, never merge) → `ship` (CMS webhook; Applied ≠ Verified).

### Agent waves

| Wave | Does |
|------|------|
| `dept-daily` | Full department fan-out: crawl + specialists + briefs + tasks + PSI + computer + prove + report |
| `seo-daily` | Same ops loop (compat) |
| `audit-full` | Heavier QC + fix proposals |
| `fix-wave` | PR/CMS proposals + QC only |
| `rank-weekly` | Sync + GSC rank watch + report |
| `psi` | PageSpeed only |
| `outreach-draft` | Draft + approval — never sends unattended |

Cron: `POST /api/jobs/agent-daily` with `x-cron-secret` runs `dept-daily` for sites with `schedule_enabled`.

## Stack

| Layer | Tech |
|-------|------|
| UI | Static HTML/JS on Cloudflare Pages |
| API | Express on Render (`server/`) |
| Data / Auth / Vault | Supabase |
| Agents | `server/src/agents/` + migration `0006_agents.sql` |
| Computer | Playwright Chromium per site under `server/data/computers/` (gitignored) |
| Verify | Live HTTP + GSC + GA4 + Clarity + Anthropic |

## Quick setup

1. **Supabase** — run all migrations in `supabase/migrations/` (includes `0006_agents.sql`). Empty platform; no seeded customer.
2. **Render** — deploy `seo-board-api` from `render.yaml`. Copy env from `server/.env.example`.
3. **Cloudflare Pages** — project `seo-board`; set `assets/app-config.js` (or `window.GB_CONFIG`) with Supabase anon URL/key and `apiBase` → Render.
4. **Google OAuth** — Web client; redirect URI `https://YOUR_API_HOST/api/oauth/google/callback`.
5. **First company** — platform admin (`admin.html`) → create company + site → **Connect Google**.
6. **Agents (optional)** — `npm run playwright:install` on the API host for live browser audits; open **Agents** and run `seo-daily`.
7. **Clarity (optional)** — `POST /api/sites/current/clarity` with `{ "url": "https://…/latest" }` as org admin.

### Cron / one-click wave

```http
POST /api/agents/run
x-cron-secret: YOUR_CRON_SECRET
Content-Type: application/json

{ "siteId": "…", "wave": "seo-daily" }
```

Authenticated admins/seo can run the same from the Agents control room (Bearer).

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

1. User ticks **Addressed** on a row (SEO Work, Report, Tasks, …).
2. API loads claim context + live probes for **that site’s** connectors.
3. Hard fail (e.g. live HTTP still 404) → **Verify failed**, checkbox clears.
4. Hard pass or LLM confirms from live evidence → **Verified**.
5. Inconclusive live evidence → **Verify failed** (never trust the tick alone).

Agent-created tasks still follow this path — Addressed remain the claim; Verified is proof.

## Product rules

See [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md) for roles, org isolation, and sync rules.

## Scripts

```bash
npm start                 # API on :8787
npm run test:product      # unit tests (includes agent policy)
npm run deploy:cf         # Cloudflare Pages bundle
npm run playwright:install  # Chromium for agent computer
```

Sample GitHub Actions YAMLs (Pages deploy, PSI, refresh) are in `docs/github-workflows/`. Copy them to `.github/workflows/` after granting the `workflow` OAuth scope on the pushing account.

## Demo data

`data/*.json` ships as tiny **example.com** fixtures so the UI renders offline. Replace by connecting tools and running sync / `POST /api/jobs/import-overview` with `siteId` + `organizationId`.

## License

Private / your terms. Do not commit `.env`, Google client secrets, or customer exports.
