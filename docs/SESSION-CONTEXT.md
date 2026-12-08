# Session context — building the "AI SEO Department" product

A record of the build session (ending 2026-12-08), so anyone (or any AI agent) picking this up knows what was asked, what was decided, what was built, and what is left.

> No credentials are recorded here on purpose. A site admin password was shared in chat during the session: **change it** if not done already.

---

## 1. The goal (in the owner's words, summarised)

- Understand the Growth Board (Cloudflare Pages UI + Supabase + Render API) and compare it with Gushwork (gushwork.ai).
- Turn the board into a **product any company can use to replace its SEO department**, going beyond Gushwork.
- Use **multiple agents and multiple models**, prefer **free / open-source**, and use the suggested projects: **OpenClaw, Hermes, MausBot, Instinct, AnyModelBot**.
- Build the plan "like a company owner" — a product every company needs.
- Build it in both repos:
  - `ArunKanagarajak/seo_board` (the product)
  - `Rytsense-Technologies/rytsensetech-growth-board` (Rytsense's own live board)
- **Don't push** (later rule): work stays local; the owner pushes and opens PRs manually. Earlier pushes were reverted.

## 2. Timeline of the session

1. **Overview + Gushwork comparison** → product plan written (`docs/PRODUCT-PLAN.md`).
2. **Build in seo_board** → AEO (AI-search visibility) + content engine + any-model LLM gateway (commit `d9b0a42`).
3. **Merge into live Growth Board** → agents + AEO ported to branch `merge-agents-aeo` without overwriting Rytsense-specific code.
4. **Applied migrations 0006–0008** to live Supabase (agents, departments, AEO tables).
5. **Code review (Qodo, 8 findings)** → all fixed with tests (see §6).
6. **Multi-model / multi-agent / OSS round** → model router, MCP server, playbooks, business plan (commit `273d538`).
7. **"Don't push" rule** → reverted remote pushes: seo_board `main` restored to `8af3de1`, PR #1 closed, pushed branches deleted.
8. **Owner pushed manually**: `merge-agents-aeo` (growth board) and `seo-board-product` (seo_board). PRs not yet opened at time of writing.

## 3. What exists today

### Agents: 26 + orchestrator (`server/src/agents/orchestrator.js` → `DEPARTMENT_ROLES`)

| Team | Agents |
|---|---|
| Sense | recon, crawler, rank-watch, psi, **ai-visibility** |
| Strategy | analyst, content, links, local-geo, **question-miner** |
| Technical | technical, onpage, schema, **llms-txt** |
| Production | brief-writer, **content-writer**, **content-reviewer** |
| Ship | director, fixer-pr, fixer-cms, **publisher** |
| Prove | qc-verify, computer, **playbook-learner** |
| Report / growth | reporter, outreach |

Bold = added this session.

### Waves (9)
`dept-daily`, `seo-daily`, `audit-full`, `fix-wave`, `rank-weekly`, `psi`, `outreach-draft`, **`aeo-weekly`** (question-miner → ai-visibility → llms-txt), **`content-engine`** (content-writer → reviewer → publisher).

Autonomy ladder per site: `off → suggest → task → pr → ship`. Every write path is autonomy-gated and approval-gated.

### Multi-model layer
- `server/src/llm/gateway.js` — providers: anthropic, openai, openrouter, groq, gemini, perplexity, deepseek, mistral, together, nvidia, huggingface, **custom** (any OpenAI-compatible: LiteLLM, vLLM, LM Studio, Modelflare), **ollama** (free/local, no key). Ordered fallback.
- `server/src/llm/router.js` — tiers:
  - **fast** (free/local first): question mining, reports
  - **writer**: content drafts
  - **judge**: briefs, reviews (a different model than the writer)
  - **answer**: AI-engine visibility checks
- Overrides: per-site `model_routing` (Agents page), `provider:model` entries, env `LLM_TIER_*`.

### MCP server (for OpenClaw / Hermes / Claude / Cursor)
- `POST /mcp` (`server/src/mcp/server.js`), JSON-RPC, protocol 2025-06-18.
- Hashed org tokens with scopes: `read` (default), `run`, `approve`. Created on the Agents page.
- Tools: seo_overview, list_issues, ai_visibility, list_drafts, list_approvals, get_playbooks, run_wave, add_question, decide_draft, decide_approval.
- Skill/setup files: `integrations/openclaw/SKILL.md`, `integrations/hermes/SKILL.md`, `integrations/claude/README.md` (config keys may vary by tool version).

### Learning (Hermes-style)
`server/src/agents/playbooks.js` — every live-verified fix becomes a playbook (`agent_memories`, kind `playbook`); brief-writer recalls them; exportable as agentskills.io `SKILL.md`.

### UI
- `aeo.html` — AI Visibility page (questions, engine mentions, drafts to approve/reject).
- `agents.html` — new waves, more key providers, brand/competitors/WordPress settings, model routing panel, MCP token panel.

### Docs
- `docs/PRODUCT-PLAN.md` — inventory, Gushwork comparison, OSS fit, org chart, roadmap.
- `docs/BUSINESS-PLAN.md` — ICP (agencies first), competition, open-core pricing ($0 self-host / $149 / $499 / $999 agency), GTM, 12-month milestones, KPIs, risks.

## 4. Open-source decisions

| Project | Decision |
|---|---|
| OpenClaw | Chat front door (Slack/WhatsApp/Telegram) via our `/mcp` endpoint + skill file. Not embedded. |
| Hermes Agent | Learning pattern copied (playbooks → skills); connects via MCP. |
| AnyModelBot | Idea covered by the `custom` OpenAI-compatible provider. |
| MausBot | Reference for open-core licensing only. |
| Instinct | Closed / invite-only — not usable. |
| Also useful | Ollama, OpenRouter, LiteLLM, Playwright (in), Crawl4AI, Langfuse, Postiz, n8n. |

## 5. Database migrations (`supabase/migrations/`)

| File | Status |
|---|---|
| 0006_agents.sql, 0007_agent_departments.sql, 0008_aeo_content.sql | **Applied** to live Supabase |
| 0009_safe_approvals.sql | **Not applied** — operation-bound single-use approvals, draft revision binding, `publishing` status. Retires old pending approvals; sends approved drafts back to `draft`. |
| 0010_model_routing.sql | **Not applied** — more key providers, `model_routing` column, `agent_api_tokens` table. |

Apply 0009 then 0010 **before** merging/deploying the growth-board branch.

## 6. Security fixes from review (all with tests)

1. No duplicate CMS writes (approval payload = exact changes).
2. SSRF blocked: restricted egress, DNS check at connect time, private/metadata IPs blocked incl. redirects and Playwright subresources (`server/src/agents/net.js`).
3. CORS allows PUT (settings/keys save from live site).
4. GSC sync stores search queries (`search_queries`) for question mining.
5. `/api/agents/run` rejects a siteId other than the authorized site (403).
6. Host GitHub/CMS/WordPress keys only for `PLATFORM_OWNER_ORG_ID`; tenants must use their own.
7. Approvals bound to one exact operation, consumed once (atomic).
8. Data sync scoped to the wave's site.

Plus: draft approval binds a revision; publish uses an atomic claim (`approved → publishing`) and idempotency checks.

Tests: `npm run test:product` — 69/69 pass (seo_board), 68/68 (growth-board branch).

## 7. Branches

| Repo | Branch | State |
|---|---|---|
| ArunKanagarajak/seo_board | `seo-board-product` | Pushed; PR to `main` pending |
| Rytsense-Technologies/rytsensetech-growth-board | `merge-agents-aeo` | Pushed; PR to `main` pending (local worktree `.merge-wt`) |

## 8. Remaining steps (owner)

1. Open PRs for both branches.
2. Supabase SQL Editor: run `0009_safe_approvals.sql`, then `0010_model_routing.sql`.
3. Render env: `PLATFORM_OWNER_ORG_ID=11111111-1111-4111-8111-111111111111` (the Rytsense org).
4. Optional: add a free model key (e.g. `GROQ_API_KEY`, `OPENROUTER_API_KEY`, Gemini).
5. Merge the growth-board PR; check Render + Cloudflare Pages deploy.
6. Live check: Agents page → set brand + competitors → run `aeo-weekly` → see AI Visibility page; approve one draft → confirm it lands in WordPress as a **draft**.

## 9. Next to build (roadmap Phase 2+)

- AI-mention share-of-voice trend chart + competitor leaderboard.
- GA4 conversions → "leads from AI search / organic" (referrers chatgpt.com, perplexity.ai).
- Per-page timeline: draft → published → indexed → ranking → clicks.
- Refresh agent for decaying pages.
- More publishers (Webflow, Shopify, Ghost, Strapi), Postiz distribution.
- Self-serve signup + Stripe, Langfuse tracing, job-queue worker, white-label.
