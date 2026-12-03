# SEO Board — company pitch & agent knowledge

Use this when explaining the product to a marketing or growth buyer. Send the link; do not read code in the call.

**Technical reference:** [PRODUCT.md](../PRODUCT.md) · **Quick start:** [README.md](../README.md)

---

## One-line sell

Your company connects Google (and optional Clarity / PageSpeed). Our agents pull the truth from those tools, open the work, watch the live site, and only call something **fixed** when evidence says so.

Not a chatbot. Not another dashboard to stare at. An **SEO ops crew that runs on a schedule**, with a control room so humans can see runs, screenshots, and approve anything outbound.

---

## The story buyers care about

```text
Connect access → Sense live data → Rank what matters → Create Team Tasks
       → Humans ship the fix → Prove on the live site → Verified (or reopen)
```

| Side | What they do |
|------|----------------|
| **Company** | Grant access once, invite the team, open **Agents**, run or schedule `seo-daily` |
| **Product** | Sense → Plan → Act → Prove on a loop |
| **Humans** | Still **implement** website and content fixes (agents do not silently rewrite the live site in Phase 1) |

**Autonomy scales with access.** No Search Console → weak SEO audit. No PageSpeed key → no speed wave. No Anthropic → weaker Ask / verify narration. **Keys = fuel.**

---

## What each agent does

They are a **growth / SEO pool** under one orchestrator. Control room: `agents.html`.

| Agent | Job in plain English | Touches |
|-------|----------------------|---------|
| **Orchestrator** | Runs a wave for one site; logs every step | Job + run history |
| **Recon** | Are we connected? How much open work? | Connections, counts |
| **Sync + weekly review** | Fresh GSC / GA4 / Clarity; refresh issue reviews | Daily sync + review jobs |
| **Analyst** | Rank high-priority problems worth tasking | Open issues |
| **Director** | Open Team Tasks without duplicates | Team Tasks |
| **PSI agent** | Speed audit → Dev tasks when PageSpeed key exists | Page Speed module |
| **Computer** | Open the real homepage; screenshot; flag login walls | Live browser session |
| **Verify runner** | Spot-check whether live URLs are still broken | Live HTTP |
| **Outreach drafter** | Draft a message only; **never send** until approval | Approvals queue |
| **Ask** | Answer questions from board data (chat, not a wave) | Stored metrics + Anthropic |

### Waves to name in the pitch

| Wave | When to mention it |
|------|--------------------|
| **`seo-daily`** | Main weekday ops loop — **lead demo** |
| **`audit-full`** | Heavier live check / computer emphasis |
| **`psi`** | Speed-only |
| **`outreach-draft`** | Growth outreach draft with human gate |

---

## How a company day looks (demo script)

1. Admin creates **company + site** → user clicks **Connect Google** (GSC + GA4). Optional Clarity. Host has PSI + Anthropic on the API.
2. Data lands on Growth Board / SEO Work / Ops / Report (the board the team already understands).
3. **Agents → Run `seo-daily`** (or cron with the host’s cron secret).
4. **Tasks appear** on Team Tasks for SEO / Dev — same board, not a side CRM.
5. Team fixes the live site (CMS, eng, content).
6. Someone ticks **Addressed** → product re-checks live evidence → **Verified** or checkbox clears (**Verify failed**).
7. Next wave: fewer open issues; no duplicate tasks; computer screenshot updates.

**Product loop:** audit → build work → prove.

---

## Keys & access checklist

### Company connects (per site)

| Access | Required? | Why |
|--------|-----------|-----|
| Google with **Search Console** + **GA4** for the domain | Yes | Fuel for SEO audit, sync, ranking |
| **Clarity** export URL | Optional | Behavior / UX signal on the board |
| Teammates (admin / seo / dev / viewer) | Yes | Who ships fixes and ticks Addressed |

### Host / self-host provides (API)

| Credential | Required? | Why |
|------------|-----------|-----|
| Supabase (DB, auth, vault) | Yes | Tenancy + stored tokens |
| Google OAuth app | Yes | Connect Google per company |
| `ANTHROPIC_API_KEY` | Strongly recommended | Ask + smarter verify language |
| `GOOGLE_PAGESPEED_API_KEY` | For speed agent | PSI wave / Dev tasks |
| `CRON_SECRET` | For unattended runs | Nightly / scheduled waves |
| Playwright on API host | For computer | Live homepage screenshots |
| Slack webhook | Optional | Dev alerts on PSI tasks |

**Pitch line:** You don’t dump spreadsheets. You grant access. The board stays filled because agents refresh it.

---

## Autonomy vs human (do not oversell)

| Autonomous today | Human still owns |
|------------------|------------------|
| Pull GSC / GA4 / Clarity / PSI into the board | Final copy; shipping CMS or code changes |
| Rank issues → create / update Team Tasks | Business exceptions and priority overrides |
| Browse homepage + screenshot | Logging in when the computer hits a login wall |
| Live prove on Addressed claims | Approving outreach drafts before any send |
| Full run log for audit trail | Merging website PRs (future fixer; never force-merge) |

- **Replace marketing spreadsheet ops** — yes.
- **Replace humans who change the website** — not yet. Agents **assign and prove**; they do not silently rewrite production content in Phase 1.

---

## Growth Board modules vs agent pool

Buyers see **modules** (where work lives) and **agents** (who fill and drive work).

| Module | Role in the sale |
|--------|------------------|
| Growth Board / SEO Ops / SEO Work | Metrics and issues are visible |
| Team Tasks | Where agents **build** the backlog |
| Page Speed | PSI agent output |
| Intelligence Report / Platform / Ask | Insight layer (Ask is Q&A; Report / Platform still more human-led today) |
| **Agents** | Control room — start waves, see runs, computer, approvals |

**Roadmap (honest, not “done”):** same Sense → Plan → Act → Prove pattern can grow specialists for Report, content ideas, and internal links — still task-creating, not silent site edits — plus an optional website fixer that opens PRs only.

---

## 5-minute call outline

1. **Pain** — audits die in sheets; “fixed” is a feeling.
2. **Promise** — connect access → agents keep the board alive and task the work → Verified only with proof.
3. **Show** — Agents control room + one Task from a real GSC issue + Addressed → Verified.
4. **Keys** — checklist above.
5. **Close** — we automate **ops and proof**; your team (or agency) still ships the fix until a PR fixer is enabled later.

---

## What not to claim

- That agents fully replace all marketing or engineering humans today.
- That LinkedIn / email sends run unattended (drafts only; approval required).
- That every board module already has its own specialist wave (SEO daily + PSI + outreach draft are the live agent waves; the rest of the board is the workplace those agents feed).
