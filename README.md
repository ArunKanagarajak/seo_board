# SEO Board

**Autonomous SEO operations product** for companies that want search work to run like a department — not a spreadsheet, and not a chat toy.

A company (or you, hosting many companies) connects their site and Google access. SEO Board pulls live Search Console / GA4 / optional Clarity / PageSpeed data onto one board, then **department agents** crawl the site, open issues, write fix briefs, create Team Tasks, optionally propose git PRs or CMS patches (by autonomy level), screenshot the live homepage, and only treat something as **Verified** when live evidence agrees.

This repository is the full product: UI, API, migrations, agents, computer (Playwright), and docs. Clone it, configure keys, and the loop works. Hosted deploy (Render + Cloudflare Pages + Supabase) is the same code path.

| Doc | Use |
|-----|-----|
| This README | End-to-end what it does, how work flows, how to run and sell it |
| [PRODUCT.md](PRODUCT.md) | Architecture, tenancy, credentials, APIs |
| [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md) | Roles, isolation, verify rules |
| [docs/COMPANY-PITCH.md](docs/COMPANY-PITCH.md) | Buyer-facing pitch language |

---

## New: multi-model agents, MCP, AI visibility (Dec 2026)

| What | Where |
|------|-------|
| AI-search visibility (ChatGPT / Perplexity / Gemini / Claude mention + citation per buyer question) | `aeo.html`, waves `aeo-weekly`, `content-engine` |
| Any model, free/local first: Anthropic, OpenAI, Gemini, Perplexity, OpenRouter, Groq, DeepSeek, Mistral, Together, NVIDIA NIM, Hugging Face, Ollama, any OpenAI-compatible URL | `server/src/llm/gateway.js`, `router.js`; Agents → Model routing |
| Chat agents (OpenClaw, Hermes, Claude, Cursor) run the department | `POST /mcp`, Agents → MCP agent tokens, `integrations/` |
| Learns from verified fixes (playbooks → SKILL.md) | `server/src/agents/playbooks.js` |
| Plans | [docs/PRODUCT-PLAN.md](docs/PRODUCT-PLAN.md), [docs/BUSINESS-PLAN.md](docs/BUSINESS-PLAN.md) |

Apply migrations `0008`–`0010` before using these features.

---

## What problem it solves

Marketing and SEO teams usually:

1. Export GSC / audits into sheets  
2. Argue about priorities in chat  
3. “Fix” something on the site  
4. Never prove the live page actually changed  
5. Lose the trail of who owns what  

SEO Board replaces that **ops department workflow**:

1. **Sense** — sync Google tools + crawl the site + PageSpeed  
2. **Plan** — specialists rank and brief issues by department  
3. **Act** — create Team Tasks (and optionally PR / CMS proposals)  
4. **Prove** — human ticks Addressed; API re-checks live evidence → Verified or clears the claim  
5. **Watch** — rank-watch reads GSC positions over time (**measured, not attributed**)

Agents do not silently rewrite production on the default settings. That honesty is intentional: buyers fear rogue bots; autonomy is an explicit ladder.

---

## End-to-end working flow

```text
                    ┌─────────────────────────────────────────┐
                    │  Company admin connects site + Google     │
                    │  (optional Clarity, org vault API keys)   │
                    └───────────────────┬─────────────────────┘
                                        │
                                        v
┌──────────────┐   sync/crawl/PSI   ┌──────────────────────────┐
│ Growth Board │ ◄───────────────── │  dept-daily agent wave   │
│ SEO Work     │                    │  (orchestrator + roles)  │
│ Ops / Report │                    └────────────┬─────────────┘
│ Page Speed   │                                 │
└──────┬───────┘                                 │
       │                                         v
       │                              issues + briefs + tasks
       │                                         │
       v                                         v
┌──────────────┐                      ┌──────────────────────┐
│ Team Tasks   │ ◄── director ─────── │ Humans / agency ship │
│ (SEO / Dev)  │                      │ CMS or code changes  │
└──────┬───────┘                      └──────────┬───────────┘
       │                                         │
       │  tick Addressed                         │
       v                                         v
┌──────────────────────────────────────────────────────────────┐
│ Live verify (HTTP + connected tools + optional Anthropic)      │
│ → Verified  or  Verify failed (checkbox clears)               │
└──────────────────────────────────────────────────────────────┘
```

### Day-in-the-life (how a company uses it)

1. **Platform admin** creates the company + site in `admin.html` (domain + name).  
2. **Company admin** signs in, opens the board, clicks **Connect Google** (Search Console + GA4 OAuth for that site). Optionally pastes a Clarity export URL.  
3. Optional: in **Agents**, paste org keys (Anthropic, PageSpeed, GitHub token, CMS webhook) — or rely on host `.env`.  
4. Set **autonomy** (start at `suggest` or `task`). Save crawl limit / repo URL if using PR mode later.  
5. Click **Run wave → `dept-daily`** (or enable schedule + cron `agent-daily`).  
6. Watch the run log: recon → sync → crawler → technical / onpage / schema / links / content / geo / rank-watch → PSI → analyst → briefs → director tasks → computer screenshot → verify → reporter.  
7. Open **Team Tasks** / **SEO Work**. Assign owners. Ship fixes on the real website.  
8. Tick **Addressed** on the issue/task row. The API proves it live.  
9. Next wave skips duplicate open tasks, refreshes crawl findings, updates rank-watch memory.  
10. For growth outreach: run `outreach-draft` → approve in Agents → humans send (product never auto-DMs LinkedIn).

That is the product loop: **audit → build work → prove**.

---

## Product surfaces (what each page is for)

| Page | Purpose |
|------|---------|
| `index.html` — Growth Board | KPI / overview snapshot for the active site |
| `seo-work.html` — SEO Work | GSC-style issues, clusters, Addressed |
| `ops.html` — SEO Ops | Drill-downs (exec / geo / page / keyword style views) |
| `report.html` — Intelligence Report | Narrative / report surface |
| `platform.html` — Internal Platform | Broader platform modules |
| `psi.html` — Page Speed | PSI scores and performance issues |
| `tasks.html` — Team Tasks | Backlog agents and humans share |
| `ask.html` — Ask | Q&A over stored board data (Anthropic) |
| `agents.html` — Agents | Control room: waves, autonomy, keys, computer, approvals, run log |
| `admin.html` — Admin | Platform superadmin: create/suspend companies |
| `onboarding.html` / `login.html` | Auth / first-run paths |

Navigation is injected by `assets/site-nav.js`. Active site comes from the live API session (`assets/live-api.js` + `assets/app-config.js`).

---

## Agents inventory (exact counts)

| Count | What |
|------:|------|
| **19** | Named department agents in the pool (`DEPARTMENT_ROLES` in `server/src/agents/orchestrator.js`) |
| **+1** | **Orchestrator** — boss that runs a wave, logs jobs/runs, fans out specialists |
| **7** | Runnable **waves** (modes that call different mixes of agents) |
| **Extra steps** | Sync, weekly review, verify — board jobs the orchestrator calls (not separate named agents) |

**Company line:** *19 specialist agents + 1 orchestrator + 7 run modes.*

Code lives under `server/src/agents/` (roles, policy, keys, settings, Playwright computer).

### Agents vs Claude / other LLMs (read this)

| | **SEO Board agent** | **LLM (Claude via Anthropic, etc.)** |
|--|---------------------|--------------------------------------|
| **What it is** | A **job role** with tools and rules inside this product | A **language model API** (brain for text / judgment) |
| **Examples** | Crawler, Director, PSI, Computer | Claude Sonnet / Opus when `ANTHROPIC_API_KEY` is set |
| **How it works** | Runs **our code**: crawl, DB writes, tasks, HTTP checks, screenshots | Reads a prompt and returns text |
| **Required to run the board?** | Yes — agents *are* the product loop | **No** for most of the loop; **optional upgrade** for writing/asking/judging |

**Most of the 19 agents do not need Claude.** They use Google data, crawl/fetch, PageSpeed API, Playwright, and the database.

**Claude (Anthropic) is used when a key exists for:**

| Surface | Uses Claude? | If no Anthropic key |
|---------|--------------|---------------------|
| **Brief writer** agent | Yes (nicer fix briefs) | Template briefs still written |
| **Ask** (`ask.html`) | Yes | Ask is weak / unavailable without a model key |
| **Addressed → Verified** | Optional narration / judgment on live evidence | Hard pass/fail rules still apply from live probes |
| Crawler, director, PSI, computer, verify, rank-watch, etc. | **No** | Run normally |

**Other clouds/APIs that are not LLMs:** Google (GSC/GA4 OAuth), PageSpeed Insights key, GitHub token (PR proposals), CMS webhook (ship mode), Supabase, Cloudflare Pages, Render. Those are **data / host / ship tools**, not chat models.

You can paste Anthropic in **Agents → Org API keys** (vault) or set `ANTHROPIC_API_KEY` on the API host. Model pin: `ANTHROPIC_MODEL` (default `auto`).

### What each of the 19 agents does

| # | Agent | What it does specifically |
|---|-------|---------------------------|
| 1 | **recon** | Checks if GSC/GA4/Clarity are connected; counts open issues/tasks |
| 2 | **crawler** | Sample crawl of the site (crawl_limit); finds status/title/meta/H1/noindex/schema/robots/sitemap problems → writes `issues` |
| 3 | **technical** | Triages indexability / robots / server-error style open issues |
| 4 | **onpage** | Groups missing/weak titles, meta descriptions, H1 issues |
| 5 | **schema** | Reviews missing JSON-LD style findings |
| 6 | **links** | Broken URL issues + internal-link opportunities from GSC pages |
| 7 | **content** | Content refresh opportunities from GSC queries (impressions/position gates) |
| 8 | **local-geo** | Geo/local review issues when an ops snapshot exists |
| 9 | **rank-watch** | Saves top pages/queries from GSC (**measured**, not “we made you #1”) |
| 10 | **psi** | PageSpeed sync + Dev tasks when PSI key exists (org vault or host env) |
| 11 | **analyst** | Ranks open high-priority issues for tasking |
| 12 | **brief-writer** | Writes fix briefs (Claude if keyed, else template) |
| 13 | **director** | Creates idempotent Team Tasks when autonomy ≥ `task` |
| 14 | **fixer-pr** | PR proposals when autonomy ≥ `pr` + repo URL + approval rules (**never merges**) |
| 15 | **fixer-cms** | CMS webhook payload when autonomy = `ship` + approval (**Applied ≠ Verified**) |
| 16 | **qc-verify** | Independent live HTTP re-checks; notes pending Addressed claims |
| 17 | **computer** | Playwright browser: homepage screenshot, login-wall takeover flag |
| 18 | **reporter** | Executive summary into `agent_memories` (feeds “report” style memory) |
| 19 | **outreach** | Outreach **draft only**; always needs human approval before any send |

**Orchestrator (+1):** starts the wave, logs every step, updates last-wave on site settings.

**Also called inside many waves (jobs, not in the 19):** daily **sync**, **weekly review**, live **verify** sample.

### How this shows up in the Intelligence Report / board

- Agents **do not invent** report metrics. They fill **issues**, **tasks**, **memories**, and PSI rows from live connectors.  
- **reporter** writes an executive synthesis into agent memory after a wave (open issue/task counts + departments touched).  
- Humans still use **`report.html`** as the Intelligence Report surface; Ask can answer from **stored** board data when Claude is configured.  
- Rank and traffic numbers on the board come from **GSC/GA4 sync**, not from the LLM.

### Waves (7 run modes)

| Wave | What it runs |
|------|----------------|
| **`dept-daily`** | Full department fan-out: crawl + specialists + briefs + tasks + PSI + computer + prove + **reporter** |
| **`seo-daily`** | Same family ops loop (compat) |
| **`audit-full`** | Heavier QC + fix proposals after sense |
| **`fix-wave`** | PR/CMS proposals + QC only |
| **`rank-weekly`** | Sync + rank-watch + **reporter** |
| **`psi`** | PageSpeed agent only |
| **`outreach-draft`** | Outreach draft + approval row |

UI: **Agents** → choose wave → **Run wave**.  
API: `POST /api/agents/run` (Bearer admin/seo or `x-cron-secret`).  
Schedule: site `schedule_enabled` + cron `POST /api/jobs/agent-daily`.

---

## Autonomy levels (critical for buyers)

Configured per site in Agents → **Site agent settings** (`GET|PUT /api/sites/current/agent-settings`).

| Level | Agents may… | Agents must not… |
|-------|--------------|-------------------|
| **`off`** | Nothing autonomous | Run department waves (skipped) |
| **`suggest`** (default) | Crawl, write issues, briefs, reports, screenshots | Create Team Tasks, open PRs, CMS write |
| **`task`** | Everything in suggest + create/link Team Tasks + PSI tasks | Open PRs or CMS write |
| **`pr`** | Everything in task + PR proposals when repo URL + approval rules | Merge PRs; silent production edits |
| **`ship`** | Everything in pr + CMS webhook writes after approval | Claim Verified without live prove |

**Always require human approval (any autonomy):** outbound messages, destructive acts, sitewide indexing changes, browser login takeover, opening PRs, CMS writes.

---

## Keys, access, and what “connect” means

Autonomy scales with what is connected. **Keys = fuel.**

### What the company connects

| Access | Required? | How |
|--------|-----------|-----|
| Site domain | Yes | Admin creates site |
| Google Search Console + GA4 | Yes for real SEO sense | **Connect Google** OAuth on the board |
| Clarity export URL | Optional | API / site clarity endpoint |
| Teammates | Yes | Members: admin / seo / dev / viewer |
| Git repo URL | For PR mode | Agents site settings |
| CMS webhook | For ship mode | Org vault `cms` provider (URL as secret) |

### What the host (or org vault) provides

| Secret | Purpose | Where |
|--------|---------|--------|
| Supabase URL + service role + anon | DB, auth, vault | `server/.env` |
| Google OAuth client id/secret + redirect | Connect Google | `server/.env` |
| `CRON_SECRET` | Unattended jobs / agent-daily | `server/.env` |
| `ANTHROPIC_API_KEY` | Ask + smarter briefs/verify language | Host env **or** org vault |
| `GOOGLE_PAGESPEED_API_KEY` | PSI agent | Host env **or** org vault |
| `GITHUB_TOKEN` | PR fixer token presence | Host env **or** org vault |
| CMS webhook URL | Ship adapter | Org vault `cms` |
| Playwright Chromium | Computer screenshots | `npm run playwright:install` on API host |

Org Admin pastes vault secrets in Agents (`PUT /api/org/secrets`). Resolution order: **org vault → host env**.

Never commit live `.env`, OAuth secrets, or customer exports.

---

## Addressed → Verified (proof, not vibes)

This is the product differentiator versus “AI said it’s fixed.”

1. Someone believes a fix is live and ticks **Addressed** (SEO Work, tasks, report surfaces, etc.).  
2. API loads that row’s context and runs **live probes** for **that site’s** connectors (HTTP, GSC/GA4/Clarity/PSI as applicable, optional Anthropic narration).  
3. Hard fail (example: URL still 404) → **Verify failed**, claim cleared.  
4. Hard pass or LLM confirms from live evidence → **Verified**.  
5. Inconclusive evidence → **Verify failed** (never trust the human tick alone for audit claims).

Agent-created tasks use the same path. **CMS “Applied” is not Verified.** **PR merged is not Verified** until the live site proves it.

---

## Stack and repo layout

| Layer | Tech | Location |
|-------|------|----------|
| UI | Static HTML/JS | `*.html`, `assets/` → Cloudflare Pages |
| API | Express (Node 20+) | `server/src/index.js` → Render / Docker / local `:8787` |
| Data / Auth / Vault | Supabase Postgres + Auth + Vault | `supabase/migrations/` |
| Agents | Orchestrator + roles + policy | `server/src/agents/` |
| Computer | Playwright persistent profiles | `server/data/computers/` (gitignored) |
| Jobs | Sync, review, PSI, verify-ack, agent-daily | `server/src/jobs*` |

Important migrations:

- `0001_product.sql` … base multi-tenant product  
- `0006_agents.sql` — memories, jobs, approvals  
- `0007_agent_departments.sql` — site agent settings, org secrets, expanded connection providers  

---

## Clone and run (local product)

### 1. Prerequisites

- Node 20+  
- A Supabase project (hosted is fine)  
- Google Cloud OAuth Web client  
- Optional: Anthropic + PageSpeed keys  

### 2. Install and env

```bash
git clone https://github.com/ArunKanagarajak/seo_board.git
cd seo_board
npm install
cp server/.env.example server/.env
# Edit server/.env — Supabase, Google OAuth, CRON_SECRET, optional Anthropic/PSI
```

Set Google redirect URI to:

`http://localhost:8787/api/oauth/google/callback` (local)  
or `https://YOUR_API_HOST/api/oauth/google/callback` (production).

### 3. Database

In Supabase SQL editor (or CLI), run **all** files in `supabase/migrations/` in order through **`0007_agent_departments.sql`**.

### 4. API + browser computer

```bash
npm run playwright:install
npm run bootstrap          # checks env + optional health
npm start                  # http://127.0.0.1:8787
```

Or: `docker compose up` (expects `server/.env`).

### 5. UI config

Edit `assets/app-config.js` (or inject `window.GB_CONFIG`) with:

- Supabase anon URL + anon key  
- `apiBase` pointing at your API (`http://127.0.0.1:8787` locally)

Open static HTML via a local static server or your Pages deploy. Sign in, open `admin.html`, create company + site, Connect Google, open `agents.html`, run `dept-daily`.

### 6. Scripts cheat sheet

```bash
npm start                   # API
npm run bootstrap           # env / health checklist
npm run test:product        # unit tests including agent policy/autonomy
npm run deploy:cf           # stage + deploy Cloudflare Pages bundle
npm run playwright:install  # Chromium for agent computer
npm run psi:weekly          # helper for PSI weekly path
```

Sample GitHub Actions YAMLs live in `docs/github-workflows/` (copy into `.github/workflows/` when the pushing account has `workflow` scope).

---

## Production deploy (multi-tenant SaaS shape)

1. **Supabase** — migrations applied; Auth configured for your app URL.  
2. **Render** — `render.yaml` service `seo-board-api`; env from `server/.env.example`; health `GET /api/health`.  
3. **Cloudflare Pages** — project name `seo-board` (or `PAGES_PROJECT_NAME`); `npm run deploy:cf`; `GB_CONFIG` / `app-config.js` → Render API + Supabase anon.  
4. **Google OAuth** — production redirect URI must match API callback.  
5. **Cron** — call `POST /api/jobs/sync`, `POST /api/jobs/review`, `POST /api/jobs/psi-weekly`, `POST /api/jobs/agent-daily` with `x-cron-secret` (or Bearer cron).  
6. **Playwright** — install Chromium on the API image/host if you want computer screenshots in production.

### Optional team login

Set **both** `TEAM_USERNAME` and `TEAM_PASSWORD` on the API. If either is missing, team login is disabled (Supabase Auth only).

### Single-tenant shortcuts

Only when one company owns the whole deploy:

```
ALLOW_GLOBAL_GA4=1
GA4_PROPERTY_ID=properties/…
ALLOW_GLOBAL_CLARITY=1
CLARITY_URL=https://…
DEFAULT_ORG_ID=…
DEFAULT_SITE_ID=…
```

---

## Main API surfaces (operators)

**Auth / me:** `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/me`  
**Admin:** `GET|POST /api/admin/companies`, suspend  
**Site:** overview, issues, tasks, sync, clarity, export  
**OAuth:** `GET /api/oauth/google/start`, callback  
**Ask:** `POST /api/ask`  
**Addressed:** `GET|POST|DELETE /api/ack`  
**PSI:** `GET /api/psi/scores`, `GET /api/psi/issues`  
**Jobs (cron):** sync, review, import-overview, psi-*, **agent-daily**  
**Agents:** run, runs, policy, computer status/screenshot, approvals, **agent-settings**, **org/secrets**

Full detail: [PRODUCT.md](PRODUCT.md) §9.

Example unattended department run:

```http
POST /api/agents/run
x-cron-secret: YOUR_CRON_SECRET
Content-Type: application/json

{ "siteId": "<uuid>", "wave": "dept-daily" }
```

---

## Demo / offline fixtures

`data/*.json` and `data/agent-crawl-sample.json` are **example.com-shaped** fixtures so the static UI can render without a live tenant. Production truth is Supabase after Connect Google + sync / agent waves. Do not commit customer dumps.

---

## Roles (who can do what)

| Role | Typical powers |
|------|----------------|
| Platform superadmin | Create/suspend companies, support across orgs |
| Company admin | Connect Google/Clarity, org secrets, autonomy, approvals |
| SEO / Dev | Run waves (write tasks), work the backlog, Ask |
| Viewer | Read board; no task writes / agent runs |

Exact matrix: [PRODUCT-RULEBOOK.md](PRODUCT-RULEBOOK.md).

---

## What this product is not (say this when selling)

- Not a guarantee of #1 rankings on a timeline — rank-watch is **measured** GSC data  
- Not unattended LinkedIn / email spam — outreach is **draft + approval**  
- Not a desktop Screaming Frog clone — crawl is a **server sample crawler** feeding the board  
- Not a fork of Rakazo / SEO Autopilot / Narwhal — we copy **patterns**, keep code in this repo  
- Not “agents silently edit production” on default autonomy  

Default story: **connect access → agents keep the board and backlog alive → humans ship → Verified only with proof.** Raise autonomy to `pr` / `ship` only when the company is ready.

---

## License

Private / your terms. Do not commit `.env`, Google client secrets, service-account JSON, or customer exports.
