# Project tracker

The one page to read before you work, and to update after you work. Any agent or person can pick up from here. Last updated: 2026-12-13.

## Where we are

| Area | State | Next action | Blocked by |
| --- | --- | --- | --- |
| Landing site | Live, honest copy, portrait FAQ art | — | — |
| Auth and brands | Working, RLS tested | — | — |
| Profile and claims | Working | — | — |
| Memory (P7) | Rows, full-text search, UI, edit as supersede, history list, context builder, 0004 applied | — | — |
| Strategy and goals | Working | Strategy version history | — |
| Weekly plan | Rule plan works, model path wired | Rebuild reads the new pillars | OpenRouter credits |
| Content and approval | Model drafts with checks, row fallback, citations | — | Free model daily limit |
| Research (P8) | Tavily search, 24h cache, people shortlist with source, reason, stage and next step, pillar topic watch once a day | Outreach drafts (4.5), follow-up list (4.6) | — |
| Chat control (P12) | Instruction writes a memory or pillar, diff shown, thread saved | More instruction kinds | — |
| Activity page | Working, newest first | Permission and rule column (P11) | — |
| Background runs | Trigger.dev dev worker runs `persona-check` | Real jobs: `weekly-plan`, `queue-drain` (P10) | Production secret key |
| Autonomy engine | Specified in `autonomy.md` | Gate and settings (P11) | Needs P9 and P10 |
| Reports | Planned in `reporting.md` | Weekly builder (P13) | Needs P10 and Resend |
| Publishing | Handoff only | X and LinkedIn apps (P9) | Platform approval |
| Mobile menu | Flat list, closes on tap and Escape; checked at 390×844 | Check on a real phone | — |
| Docs | 24 files, one vision | Keep in sync each step | — |

## In progress

Nothing is half built. P7, P8 and P12 work and passed their checks, plus the pillar topic watch and shortlist stage with a next step. The next unblocked research steps are outreach drafts (4.5) and the follow-up due list (4.6). P9, P10 and P13 need external keys.

## Running processes

| Process | Command | Port |
| --- | --- | --- |
| Next dev | `npm run dev` | 127.0.0.1:3000 |
| Trigger.dev dev | `npx trigger.dev@4.9.7 dev` | none |

Both run in the background. Stop one before you change its config.

## Keys and services

| Key | State |
| --- | --- |
| Supabase URL, keys | Set, live |
| `OPENROUTER_API_KEY` | Set. Account has no credits; the free model hit its 50-a-day limit on 2026-12-13 and returned 429 |
| `TAVILY_API_KEY` | Set. Live search and people discovery verified |
| `TRIGGER_SECRET_KEY` (dev) | Set in `.env.local` |
| `TRIGGER_SECRET_KEY` (prod) | Needed before a production deploy |
| Resend, Sentry, PostHog | Empty |
| X, LinkedIn client IDs | Empty, app approval needed |

## Task board

Use `task-list.md` for the full list, `roadmap.md` for the order and `implementation-plan.md` for file-level detail. This board is the short form.

### Now

1. P10 Durable runs: queue table, Trigger.dev jobs, retries, pause (needs the production key).
2. P12 more instruction kinds: a wider set, still with a diff and no permission change.
3. Research shortlist: outreach drafts (4.5) and follow-up due list (4.6).

### Next

4. P9 Accounts: X and LinkedIn OAuth, token vault, reconnect.
5. P11 Autonomy gate and settings.
6. P13 Weekly review page and mail.
7. P14 Hardening: Sentry, PostHog, settings, legal, backups.

### Later

Billing, second brand switch, more platforms, embeddings, reviewer role.

## Decisions made this week

| Date | Decision | File |
| --- | --- | --- |
| 2026-12-12 | Autonomous brand manager is the product | `product-plan.md` |
| 2026-12-12 | Supervised is the default mode; permission gate is code | `autonomy.md` |
| 2026-12-12 | Keys live in env and Vercel, never in a table or the client | `decisions.md` |
| 2026-12-12 | Trigger.dev runs the background work | `decisions.md` |
| 2026-12-12 | Free model until OpenRouter credits exist | `decisions.md` |
| 2026-12-12 | FAQ art is portrait | `design-system.md` |
| 2026-12-13 | Chat reads a small set of clear instructions in code, not in a prompt | `decisions.md` |
| 2026-12-13 | A draft keeps the rows it cited and its check result | `database.md` |

## How to work here

1. Read this page, then `readiness.md`, then the phase you plan to touch.
2. Write the check before the code. The check is in `roadmap.md` or `testing.md`.
3. Keep one change per commit and use `type(scope): why`.
4. Run `npm run typecheck` and `npm run build` before a push.
5. Update this page, `readiness.md` and `task-list.md` when a phase moves.
6. Never print a secret. Keys go in `.env.local` and the Vercel dashboard.
7. No fake data. An example is labelled as an example.
8. Do not start P11 before P9 and P10. The gate needs a real publish path and real runs.

## Migrations

Run `node scripts/apply-migration.mjs <file>`. The direct database host is IPv6 only, so the script uses the session pooler in `eu-west-2`.

| File | Contents | Applied |
| --- | --- | --- |
| `0004_memory_and_drafts.sql` | Memory kind, source, confidence, topics, status; draft refs and checks | 2026-12-13 |
| `0005_research.sql` | `research_results` cache; people source, reason, topic | 2026-12-13 |
| `0006_draft_source_rows.sql` | `draft_source` allows `rows` | 2026-12-13 |
| `0007_agent_changes.sql` | Chat instruction and diff | 2026-12-13 |

No new migration for memory edit. `superseded_by` is from `0004`.

## Checks that ran

| Check | Command | Result |
| --- | --- | --- |
| P7 search and fallback | `npx tsx scripts/check-p7.ts` | Phrase found; fallback cites the row; all checks pass; an unsourced number fails |
| P8 research | `npx tsx scripts/check-p8.ts` | 8 results; second call cached; 8 people with a source and a reason; watch ran twice with one search; page read shows 8 for the pillar; stage save and update work; a missing person is rejected |
| P12 chat | `npx tsx scripts/check-p12.ts <brandId> "RAG evaluations"` | Pillar added; next plan uses it; diff recorded |
| Memory page | Browser at 1440 | Rows, badges, search and remove shown |
| Research page | Browser at 1440 | Search form and shortlist with open links |
| Chat page | Browser at 1440 | Thread and instruction form shown |

Screenshots: `.preview/p7-memory.png`, `.preview/p8-research.png`, `.preview/p12-chat.png`.

## Update log

| Date | Change |
| --- | --- |
| 2026-12-14 | Shortlist stage and next step saved in `relationships`; shown and editable on the Research page |
| 2026-12-14 | P8 topic watch: one cached search per pillar per day, run from the Research page |
| 2026-12-14 | Memory edit: a new row replaces the old one; the old row stays as superseded with a link and shows in History |
| 2026-12-13 | P12 chat: instruction, memory or pillar write, diff, thread |
| 2026-12-13 | P8 research: Tavily search, cache, people shortlist |
| 2026-12-13 | P7 memory: search, UI, context builder, model draft with checks and a row fallback |
| 2026-12-12 | Trigger.dev 4.9.7 installed, `persona-check` ran twice in dev |
| 2026-12-12 | Mobile menu checked at 390×844; theme toggle hidden while the menu is open |
| 2026-12-12 | Mobile menu rebuilt: flat links, sign in, get started, Escape to close |
| 2026-12-12 | OpenRouter and Tavily keys set; Tavily verified |
| 2026-12-12 | Vision, autonomy, memory, research, reporting, security and testing docs written |
| 2026-12-12 | FAQ art changed to a portrait frame |
