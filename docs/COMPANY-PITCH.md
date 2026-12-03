# SEO Board — company pitch & agent knowledge

Use this when explaining the product to a marketing or growth buyer. Send the link; do not read code in the call.

**Technical reference:** [PRODUCT.md](../PRODUCT.md) · **Quick start:** [README.md](../README.md)

---

## One-line sell

Your company connects Google (and optional Clarity / PageSpeed). Our **department agents** crawl and audit, open work, optionally propose PRs/CMS patches by autonomy level, watch the live site, and only call something **fixed** when evidence says so.

Not a chatbot. Not another dashboard. An **SEO ops department that runs on a schedule**, with a control room for runs, screenshots, keys, and approvals.

---

## Market context (why this shape)

Open-source SEO agents (SEO Autopilot, Searchlight, Narwhal, crawler tools) proved the loop **Detect → Explain → Fix → Verify**. Personal-agent stacks (Rakazo-style) proved **named bots + computer + approvals**. SEO Board’s wedge is multi-tenant **ops board + department agents + Addressed→Verified**, sold as a business product—not a desktop spider and not a general chat bot.

---

## The loop

```text
Connect access → Crawl + GSC Sense → Department specialists → Briefs/Tasks
  → (optional) PR / CMS by autonomy → Live Prove → Rank watch (measured, not attributed)
```

**Autonomy levels (per site)**

| Level | What agents may do |
|-------|--------------------|
| `off` | Nothing autonomous |
| `suggest` | Issues + briefs only (default) |
| `task` | Create Team Tasks |
| `pr` | Propose git PRs (never merge) after approval rules |
| `ship` | CMS webhook writes (reversible payload) after approval — Applied ≠ Verified |

Sensitive acts (outreach, destructive, sitewide indexing, browser login) **always** need human approval.

---

## Agents count (exact)

- **19** named department agents  
- **+1** orchestrator (runs the wave and logs every step)  
- **7** waves: `dept-daily` (main), `seo-daily`, `audit-full`, `fix-wave`, `rank-weekly`, `psi`, `outreach-draft`

### Agents vs Claude / LLMs

| | Agents | Claude / LLM |
|--|--------|--------------|
| Meaning | Job roles in SEO Board (crawl, task, prove…) | Optional language brain (Anthropic API) |
| Need it to run? | Yes — this *is* the product | No for most agents |
| Used for | Tools + database + Google/PSI/browser | Brief writer, Ask, optional verify narration |

**Not LLMs:** Google GSC/GA4, PageSpeed key, GitHub token, CMS webhook, Supabase, hosting (Render/Cloudflare).

### Department agents (the pool)

| Agent | Job |
|-------|-----|
| recon | Connections + backlog counts |
| crawler | Sample site crawl → technical/onpage seeds |
| technical | Indexability / robots / errors |
| onpage | Titles, meta, H1s |
| schema | JSON-LD hints |
| links | Broken URLs + internal link opportunities |
| content | GSC query refresh opportunities |
| local-geo | Geo/local review from ops snapshots |
| rank-watch | GSC position/page tracking (measured) |
| psi | Core Web Vitals / PageSpeed tasks |
| analyst | Cross-department prioritization |
| brief-writer | Fix briefs (Claude if keyed, else template) |
| director | Idempotent Team Tasks |
| fixer-pr | PR proposals when repo + autonomy≥pr |
| fixer-cms | CMS webhook when autonomy=ship |
| qc-verify | Independent live re-check |
| computer | Playwright homepage screenshot / login wall |
| reporter | Executive synthesis into memory (feeds report-style summary) |
| outreach | Draft only + approval |

**Report honesty:** agents do not invent Intelligence Report numbers. Metrics come from GSC/GA4/PSI sync; reporter summarizes counts into memory; Ask uses Claude only on stored data.

---

## Keys & access

**Company:** Google OAuth (GSC + GA4), optional Clarity, teammates, site domain.  
**Host or org vault:** Anthropic, PageSpeed, GitHub token, CMS webhook URL. Org Admin pastes keys in Agents control room (`/api/org/secrets`); host `.env` is fallback.

Clone path: copy `server/.env.example` → `server/.env`, apply migrations through `0007_agent_departments.sql`, `npm run bootstrap`, `npm start`, open `agents.html`.

---

## Demo script (5 minutes)

1. Create company + site → Connect Google.  
2. Agents → set autonomy `task` → Run `dept-daily`.  
3. Show crawler/department steps + Team Tasks.  
4. Tick Addressed → Verified or Verify failed.  
5. Raise autonomy to `pr` only when git repo is connected; show approval gate.

**Do not claim** guaranteed #1 rankings or unattended LinkedIn sends.
