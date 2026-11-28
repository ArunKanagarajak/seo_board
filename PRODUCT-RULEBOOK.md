# SEO Board product rule book

Reference for building and operating the multi-company product. The screens stay. The live store is Supabase. Express performs Google sync, Claude reviews, and the ask box.

This file is the operating contract. If a later change conflicts with it, update this file in the same change.

## 1. Who may do what

### Superadmin

The platform owner. Not a member of a customer company unless they also hold a membership.

Allowed:

- Create a company, its first site, and its first admin invite
- Suspend or reactivate a company
- See the company list, last sync, and plan
- Open one company’s board for support (recorded in `audit_log`)
- See failed syncs across companies

Forbidden:

- Mark a customer task done
- Assign a task to a person inside a company
- Put a Google refresh token or the Anthropic key into a screen, a ticket, or a chat
- Bypass company scope without an `audit_log` row

### Client

A user with a membership on one organization.

Roles:

- **admin** — connect Google, set Clarity URL, invite teammates, manage sites, create and update tasks, use the ask box
- **seo** — create and update tasks, use SEO Work and the ask box, cannot disconnect Google or invite people
- **dev** — update task status and notes, read issues and reviews
- **viewer** — read dashboards, issues, and tasks; cannot create tasks, change status, connect Google, or use the ask box

A client never lists other companies, never reads another company’s metrics, and never receives another company’s token in an API response.

## 2. Tenancy

- `organizations` → `sites` → `connections` (per `site_id` + provider)
- Metrics, issues, tasks, acknowledgements always carry `organization_id` / `site_id`
- `resolveSite` uses `siteId`, then membership org, then support org — never a hard-coded customer UUID
- Empty platform after migrations; first company is created via Admin

Two-company test, required before a real second customer: company B’s user receives no company A rows from overview, issues, tasks, or the ask box.

## 3. Connectors

| Provider | Rule |
|----------|------|
| GSC | OAuth per site; property matched to site domain |
| GA4 | OAuth per site; property matched to site domain (global env only if `ALLOW_GLOBAL_GA4=1`) |
| Clarity | Per-site HTTPS export URL on `connections.external_property_id` |
| Anthropic | Server env only; used for Ask and Addressed verify |

## 4. Addressed verify

- Human claim is never enough for audit findings / fixes / GSC URL errors when live evidence contradicts it
- Live HTTP follows redirects; final 404/5xx → Verify failed
- Verified updates only that item (no full-site invent)
- Checkbox unchecks on Verify failed

## 5. Environments

- **Pages** serves HTML; set `GB_CONFIG.apiBase` to the Express origin
- **Render** holds secrets and OAuth callback
- A data sync never triggers a Pages deploy
- No customer production JSON in the public product repo

## 6. Acceptance before a second customer

- Superadmin can create company B without touching company A data
- Company B Connect Google stores tokens only for B’s site
- Addressed on a still-broken URL returns Verify failed
- Team login defaults are not baked into source (env only)
