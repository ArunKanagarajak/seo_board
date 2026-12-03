# SEO Board — product knowledge

Canonical reference for building, deploying, and operating **SEO Board** as a **generic multi-tenant product**. Each customer brings their own Supabase project (or shares yours), Google OAuth app, Anthropic key, and optional PSI/Slack/team-login credentials. Nothing in this repo is tied to a single brand.

**Related docs**

- [README.md](README.md) — quick start and scripts
- [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md) — operating contract (roles, isolation, verify rules)

---

## 1. What it is and who it is for

**SEO Board** is an operations board for SEO, content, and engineering teams. It pulls **Google Search Console**, **GA4**, optional **Microsoft Clarity**, and optional **PageSpeed Insights** into one UI: overview KPIs, GSC issues, SEO Work clusters, intelligence report, platform modules, ops drill-downs, tasks, and an **Ask** box grounded in live store data.

**Audience**

| Persona | Use |
|---------|-----|
| **Platform superadmin** | Hosts the product, creates companies, support access, monitors sync |
| **Company admin** | Connects Google, Clarity, invites teammates, manages sites |
| **SEO / dev / viewer** | Day-to-day dashboards, tasks, addressed/verify workflow |

**Differentiator:** humans mark items **Addressed** when they believe a fix is live; the API **verifies** with live HTTP, connected Google tools, PSI, and Anthropic. Failed verification **unchecks** the claim. Stored metrics alone are not enough for audit/fix claims when live evidence disagrees.

---

## 2. Product model

| Mode | Description |
|------|-------------|
| **Multi-tenant SaaS** | One Express API + one Pages UI; many `organizations`, each with sites, members, and scoped data |
| **Single-company self-host** | Same stack for one company; optional `DEFAULT_ORG_ID` / `DEFAULT_SITE_ID` and `ALLOW_GLOBAL_*` env shortcuts |

**Not in this repo:** per-customer billing, Stripe, custom domains per tenant, white-label DNS. Those are **out of scope** (see §12).

---

## 3. Architecture

```mermaid
flowchart LR
  subgraph Browser
    Pages[Cloudflare Pages\nstatic HTML + GB_CONFIG]
  end
  subgraph Render
    API[Express API\nserver/]
  end
  subgraph Supabase
    Auth[Auth]
    PG[(Postgres)]
    Vault[Vault\nrefresh tokens]
  end
  Google[Google OAuth\nGSC + GA4]
  Anthropic[Anthropic API]
  PSI[PageSpeed API]
  Slack[Slack webhook\noptional]

  Pages -->|Bearer JWT or team token| API
  API --> Auth
  API --> PG
  API --> Vault
  API --> Google
  API --> Anthropic
  API --> PSI
  API --> Slack
```

| Layer | Location | Responsibility |
|-------|----------|----------------|
| **UI** | Cloudflare Pages (`index.html`, `report.html`, `ops.html`, …) | Read-only config in `window.GB_CONFIG`; calls API with user or team session |
| **API** | Render (`render.yaml` → `seo-board-api`) | Auth, tenancy, OAuth, sync jobs, Ask, Addressed verify, PSI cron endpoints |
| **Data / Auth / secrets** | Supabase | Postgres schema, RLS for authenticated reads, Vault for Google refresh tokens |

**Pages Functions** (optional): `functions/` at repo root — e.g. Fixes API at `/api/fixes` when KV is configured in `wrangler.toml`.

**Local dev:** `npm start` → API on `:8787`; open static HTML from repo root or `.cf-pages/` after `npm run deploy:cf` staging.

---

## 4. Tenancy and data model

Hierarchy:

```
organizations (company)
  └── sites (domain)
        ├── members (user + role)
        ├── connections (gsc | ga4 | clarity) per site
        ├── metric_daily, site_snapshots, search_pages, search_queries
        ├── issues, issue_reviews, recommendations
        ├── tasks, task_events
        ├── acknowledgements (Addressed / verify)
        ├── ask_threads, ask_messages
        └── agent_runs, audit_log
```

**Site resolution** (`resolveSite` in the API): `?siteId=` → else platform admin `x-support-org` → else caller’s first membership → else first site (platform admin only). Never a hard-coded customer UUID.

**Isolation:** every metric, issue, task, and ack row carries `organization_id` and (usually) `site_id`. API checks `canReadOrg` / role helpers before writes.

**Platform tables:** `platform_admins` (superadmin), `audit_log` (support and admin actions).

**Migrations:** apply all files in `supabase/migrations/` in order on an **empty** project. No seeded customer.

---

## 5. Roles and permissions

### Superadmin (`platform_admins`)

- Create company + first site + invite first **admin** (`POST /api/admin/companies`)
- List companies, suspend/reactivate (`POST /api/admin/companies/:id/suspend`)
- Open a customer board with `x-support-org: <org uuid>` (audited)
- Must **not** complete customer tasks or expose secrets in UI

### Client roles (`members.role`)

| Role | Read boards | Tasks write | Connect Google / Clarity | Invite / admin | Ask |
|------|-------------|-------------|---------------------------|----------------|-----|
| **admin** | yes | yes | yes | yes | yes |
| **seo** | yes | yes | no | no | yes |
| **dev** | yes | status/notes | no | no | yes |
| **viewer** | yes | no | no | no | no |

Enforcement lives in `server/src/scope.js` (`canAdminOrg`, `canWriteTask`, `canAsk`, …) and route handlers in `server/src/index.js`.

**Team login (optional):** shared username/password on the API issues a short-lived team JWT (`POST /api/auth/login`). Disabled unless **both** `TEAM_USERNAME` and `TEAM_PASSWORD` are set. Supabase Auth remains the primary path for real users.

---

## 6. Credentials and integrations checklist

Use **Render** (or local `server/.env`) for server secrets. Use **Pages** only for public client values. Never put service role, cron secret, Google client secret, or Anthropic key in Pages or `assets/app-config.js`.

### 6.1 Supabase (Render API)

| Variable | Required | Where |
|----------|----------|--------|
| `SUPABASE_URL` | yes | Render / `server/.env` |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Render only (API uses admin client) |
| `SUPABASE_ANON_KEY` | yes | Render **and** Pages `GB_CONFIG` |

**Supabase setup:** run migrations; create first Auth user; insert that user’s UUID into `platform_admins` for superadmin access.

### 6.2 Google OAuth (Render API)

| Variable | Required | Notes |
|----------|----------|--------|
| `GOOGLE_CLIENT_ID` | yes | Google Cloud Console → OAuth 2.0 Web client |
| `GOOGLE_CLIENT_SECRET` | yes | Render only |
| `GOOGLE_REDIRECT_URI` | yes | Must match Console exactly, e.g. `https://YOUR_API.onrender.com/api/oauth/google/callback` |

**Scopes:** Search Console readonly + Analytics readonly. After callback, refresh token is stored in **Vault**; GSC/GA4 property IDs are saved on `connections`.

**Optional bootstrap (single property dev):** `GSC_SITE_URL=https://example.com/`

**Flows:** `GET /api/oauth/google/start` (org **admin**), `GET /api/oauth/google/callback` (Google redirect).

### 6.3 Clarity (per site)

Not OAuth. Org **admin** (or platform admin) sets an HTTPS JSON export URL:

```http
POST /api/sites/current/clarity
Content-Type: application/json
Authorization: Bearer <supabase access token>

{ "url": "https://your-clarity-export/latest" }
```

Stored on `connections` (`provider: clarity`, `external_property_id` = URL).

**Single-tenant shortcut:** `ALLOW_GLOBAL_CLARITY=1` and `CLARITY_URL=…` on the API (applies to import/sync paths when enabled).

### 6.4 Anthropic (Render API)

| Variable | Required | Notes |
|----------|----------|--------|
| `ANTHROPIC_API_KEY` | yes for Ask + verify | Server only |
| `ANTHROPIC_MODEL` | no | Default `auto` picks newest Claude at runtime; pin an model id if needed |

### 6.5 Team login (optional, Render API)

| Variable | Required | Notes |
|----------|----------|--------|
| `TEAM_USERNAME` | pair | Both must be set to enable |
| `TEAM_PASSWORD` | pair | |
| `TEAM_SESSION_MINUTES` | no | Default 30 |
| `TEAM_EMAIL_DOMAIN` | no | Synthetic email domain for team actor |

### 6.6 CORS, public URL, cron (Render API)

| Variable | Required | Notes |
|----------|----------|--------|
| `PUBLIC_APP_URL` | recommended | Pages origin (no trailing slash); added to CORS allow list |
| `CORS_ORIGINS` | optional | Comma-separated extra origins (previews, custom hosts) |
| `CRON_SECRET` | yes for jobs | Send as header `x-cron-secret: <value>` on all `POST /api/jobs/*` |

Also used as fallback for team session signing if `SESSION_SECRET` is unset (`server/src/team-auth.js`).

### 6.7 PageSpeed Insights and Slack (optional, Render API)

| Variable | Required | Notes |
|----------|----------|--------|
| `GOOGLE_PAGESPEED_API_KEY` | for PSI scan | Google Cloud API key with PSI enabled |
| `PSI_MAX_PAGES` | no | Cap pages per site |
| `SLACK_WEBHOOK_URL` | no | Dev alerts when PSI tasks are created |
| `SLACK_DEV_CHANNEL` | no | e.g. `#dev-alerts` |

Cron: `POST /api/jobs/psi-sync`, `psi-tasks`, `psi-weekly` (weekly bundle). Sample scheduler: `docs/github-workflows/psi-jobs.yml`.

### 6.8 Single-tenant shortcuts (optional, Render API)

Only when one company truly uses the deploy:

```
DEFAULT_ORG_ID=<uuid>
DEFAULT_SITE_ID=<uuid>
ALLOW_GLOBAL_GA4=1
GA4_PROPERTY_ID=properties/123456789
ALLOW_GLOBAL_CLARITY=1
CLARITY_URL=https://…
```

Required for `scripts/import-product.mjs` and optional defaults on `POST /api/jobs/import-overview`.

### 6.9 Cloudflare Pages (client)

Set before or inside `assets/app-config.js` via `window.GB_CONFIG`:

| Key | Example | Notes |
|-----|---------|--------|
| `apiBase` | `https://your-api.onrender.com` | Express origin |
| `supabaseUrl` | `https://xxx.supabase.co` | |
| `supabaseAnonKey` | `eyJ…` | Anon key only |
| `productName` | `SEO Board` | Optional label |

Local default: `apiBase` → `http://localhost:8787` when hostname is localhost.

**Deploy token (CI/local):** `CLOUDFLARE_API_TOKEN` or `secrets/cloudflare-api-token.txt`. **Project name:** `PAGES_PROJECT_NAME` or default `seo-board` (`scripts/deploy-cloudflare.mjs`).

---

## 7. Onboarding flow (new environment)

1. **Supabase** — new project; run `supabase/migrations/*.sql`; add first user to `platform_admins`.
2. **Render** — connect repo; use `render.yaml`; copy env from `server/.env.example`; set all §6 server variables.
3. **Google Cloud** — OAuth client + authorized redirect URI = your API callback.
4. **Cloudflare Pages** — project `seo-board` (or `PAGES_PROJECT_NAME`); configure `GB_CONFIG` with `apiBase`, Supabase url/anon key; deploy via `npm run deploy:cf` or `docs/github-workflows/deploy-pages.yml`.
5. **Superadmin** — sign in (Supabase) → open `admin.html` → **Create company** (name, domain, admin email).
6. **Company admin** — accepts invite, signs in → **Connect Google** on the board (`/api/oauth/google/start`).
7. **Clarity (optional)** — `POST /api/sites/current/clarity` with export URL.
8. **Sync** — manual `GET /api/sites/current/sync` for status; schedule `POST /api/jobs/sync` with `x-cron-secret`; optional PSI weekly job.
9. **Bootstrap from demo JSON (optional)** — set `DEFAULT_ORG_ID` + `DEFAULT_SITE_ID`, run `node scripts/import-product.mjs` to load `data/*.json` into **that** site only.

---

## 8. Addressed → live verify → Verified / Verify failed

**UX:** User checks **Addressed** on a row (SEO Work, report, KPIs, tasks, etc.).

**API:** `POST /api/ack` with `sourceKind`, `sourceId`, and a snapshot (url, category, metrics, …). Server:

1. Inserts/updates `acknowledgements` (`verify_status: pending`).
2. Runs `verifyAck`: live probes (`server/src/jobs/live-probe.js`) for **that item only**.
3. Applies **hard rules** before LLM (`server/src/jobs/verify-ack.js`).

**Outcomes**

| UI | `verify_status` | Behavior |
|----|-----------------|----------|
| Verified | `confirmed` | Claim stands; detail stored in `verify_detail` |
| Verify failed | `failed` | Checkbox cleared; reason in `verify_detail` |

**Hard fail examples (non-exhaustive)**

- Live HTTP final status 404/403/5xx on URL/error-category claims (redirects followed).
- PSI re-scan: claimed audit still critical/high.
- GSC inspection still shows bad coverage.
- KPI/metric regressions vs claim snapshot.
- Cannibalization or internal-link endpoints still unhealthy.
- Missing `ANTHROPIC_API_KEY` when no hard-pass evidence exists.
- Inconclusive live evidence → **failed** (human tick alone is insufficient).

**Reads:** `GET /api/ack`, `GET /api/ack?today=1` for daily summary. **Uncheck:** `DELETE /api/ack`.

---

## 9. Key API surfaces

**Health**

- `GET /api/health`

**Auth**

- `POST /api/auth/login`, `POST /api/auth/refresh` (team)
- `GET /api/me`

**Admin (superadmin)**

- `GET /api/admin/companies`
- `POST /api/admin/companies` — body: `{ name, domain, adminEmail }`
- `POST /api/admin/companies/:id/suspend` — body: `{ status: "active" | "suspended" }`

**Current site** (Bearer + optional `siteId` / `x-support-org`)

- `GET /api/sites/current/overview`
- `GET /api/sites/current/issues`
- `GET /api/sites/current/tasks`, `GET|POST /api/tasks`, `POST /api/tasks/:id`
- `GET /api/sites/current/sync`
- `POST /api/sites/current/clarity`
- `GET /api/sites/current/export/issues.csv`

**Google OAuth**

- `GET /api/oauth/google/start`
- `GET /api/oauth/google/callback`

**Ask**

- `POST /api/ask` — roles admin/seo/dev

**Addressed**

- `GET|POST|DELETE /api/ack`

**PSI (authenticated reads)**

- `GET /api/psi/scores`
- `GET /api/psi/issues`

**Jobs (header `x-cron-secret: CRON_SECRET`)**

- `POST /api/jobs/sync` — daily GSC/GA4/Clarity pull
- `POST /api/jobs/review` — weekly issue review agent
- `POST /api/jobs/import-overview` — push `latest.json` body + `siteId` / `organizationId`
- `POST /api/jobs/psi-sync`, `psi-tasks`, `psi-weekly`

**Autonomous department agents** (Bearer admin/seo or `x-cron-secret`)

- `POST /api/agents/run` — `{ siteId, wave }` where `wave` is `dept-daily` | `seo-daily` | `audit-full` | `fix-wave` | `rank-weekly` | `psi` | `outreach-draft`
- `POST /api/jobs/agent-daily` — cron: all sites with `schedule_enabled` (or body `siteId`)
- `GET|PUT /api/sites/current/agent-settings` — autonomy, crawl_limit, repo_url, schedule
- `GET|PUT /api/org/secrets` — org vault for `anthropic` | `psi` | `github` | `cms` (host env fallback)
- `GET /api/agents/runs` · `policy` · `computer/:siteId/*` · `approvals`

UI: [`agents.html`](agents.html). Migrations: `0006_agents.sql`, `0007_agent_departments.sql`. Runtime: `server/src/agents/` department roles + crawler + fixer_pr/cms + QC.

**Autonomy:** `off` → `suggest` (default) → `task` → `pr` → `ship`. Company pitch: [docs/COMPANY-PITCH.md](docs/COMPANY-PITCH.md).

**Inventory:** **19** department agents + **1** orchestrator + **7** waves. Most agents are tool/DB/Google/PSI/Playwright — they do **not** require Claude. Anthropic (`ANTHROPIC_API_KEY` or org vault) upgrades **brief-writer**, **Ask**, and optional verify narration. Full role table and LLM split: [README.md](README.md#agents-inventory-exact-counts).

Addressed → Verified remains the source of truth for “fixed.” PRs never force-merge; CMS Applied ≠ Verified. Reporter memory does not invent GSC/GA4 metrics for Intelligence Report.

---

## 10. Data layout (`data/`)

The `data/` directory holds **demo fixtures only** (e.g. example.com-shaped JSON) so the static UI renders offline and importers have a sample shape.

| Path | Purpose |
|------|---------|
| `data/latest.json` | Overview snapshot shape |
| `data/gsc-issues.json`, `data/audit.json`, … | Module fixtures |
| `data/history/` | Optional dated snapshots |

**Rules:** do not commit customer production exports, service account JSON, or `.env`. Production data lives in **Supabase** after connect + sync. `.cf-pages/data/` is a deploy bundle copy, not source of truth.

---

## 11. Deploy

### Render (API)

- Blueprint: [`render.yaml`](render.yaml) — service `seo-board-api`, Node 22, health `GET /api/health`.
- Start: `npm start` (from repo root; Express in `server/`).

### Cloudflare Pages (UI)

- Config: [`wrangler.toml`](wrangler.toml) — `pages_build_output_dir = ".cf-pages"`.
- Script: `npm run deploy:cf` → stages static assets into `.cf-pages/`, runs `wrangler pages deploy` with project name `PAGES_PROJECT_NAME || seo-board`.
- Optional KV for Fixes: create namespace, set id in `wrangler.toml`.

### GitHub Actions (samples)

Copy from `docs/github-workflows/` into `.github/workflows/` when the pushing GitHub user has **workflow** scope:

| File | Purpose |
|------|---------|
| `deploy-pages.yml` | Deploy on static/data changes |
| `psi-jobs.yml` | Weekly PSI sync + tasks via API |
| `refresh.yml` | Legacy demo `data/latest.json` refresh (not multi-tenant production path) |

Secrets for PSI workflow: `GB_API_BASE`, `CRON_SECRET`. For Pages deploy: `CLOUDFLARE_API_TOKEN`.

### Tests

```bash
npm run test:product
```

---

## 12. Out of scope

- Subscription billing, invoices, plan enforcement in app
- Per-tenant custom domains or automatic TLS for customer brands
- Embedding customer Google client secrets in the UI
- Storing production customer dumps in the public product git repo
- Automatic merge/deploy of customer website code (PSI fix agents may open PRs in **their** site repo when configured separately)
- Unattended LinkedIn / email sends (agents may **draft** only; approval required)
- Vendoring third-party “computer use” agent frameworks into this repo

---

## 13. Mental model for operators

1. **Pages** = thin client; all authority and secrets on **Render**.
2. **One API** serves many companies; isolation is **org/site** + RLS + handler checks.
3. **Connect Google** per site is the main onboarding gate for live metrics.
4. **Addressed** is a claim; **Verified** requires live evidence (or hard pass rules).
5. **Agents** audit → create tasks → optional browser proof; humans approve outreach and tick Addressed.
6. Change behavior that affects customers → update [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md) in the same PR.

For day-to-day commands and a shorter setup list, see [README.md](README.md).