# Project tracker

The one page to read before you work, and to update after you work. Any agent or person can pick up from here. Last updated: 2026-12-16.

## Where we are

| Area | State | Next action | Blocked by |
| --- | --- | --- | --- |
| Landing site | Live, honest copy, portrait FAQ art, generated hero art, section scroll motion on every section | — | — |
| Auth and brands | Working, RLS tested | — | — |
| Profile and claims | Working | — | — |
| Memory (P7) | Rows, full-text search, UI, edit as supersede, history list, context builder, 0004 applied | — | — |
| Strategy and goals | Working, version history and change note (2.4) | Monthly check accept path built | — |
| Weekly plan | Rule plan works, model path wired, rejected topics are left out (3.5) | — | OpenRouter credits |
| Content and approval | Model drafts with checks, row fallback, citations, source re-check at approval (8.2) | — | Free model daily limit |
| Calendar (3.6) | Schedule a draft, due runner asks for approval on time, hourly job | Publish API | P9 |
| Research (P8) | Tavily search, 24h cache, people shortlist, stage, next step, pillar watch, injection screen (8.3) | — | — |
| Follow-ups (4.6) | People with no touch for 10 days, log a touch | — | — |
| Opportunities (4.7) | Source, reason, pillar, status | — | — |
| Outreach (4.5) | Message draft waits for approval; never sent by the agent | Send API | P9 |
| Chat control (P12) | Instruction writes a memory or a versioned pillar change, diff shown | More instruction kinds | — |
| Activity page | Working, newest first | — | — |
| Token vault (5.3) | AES-256-GCM, key from env, no plain token in a row or log | OAuth flow | P9 |
| Reconnect (5.4) | Dead token clears, status `needs_reconnect`, one notice | OAuth flow | P9 |
| Post metrics (5.6) | Manual numbers on a handed off or published draft | API capture | P9 |
| Autonomy (P11) | Mode, 11 permissions, limits, quiet hours, pause, audit rule, earned autonomy | Real publish path | P9 |
| Durable queue (7.2) | Lease, reclaim, retry with backoff, budget stop, pause and resume; `queue-drain` ran on the dev worker | Production key | P10 |
| Schedules (7.3) | Hourly `scheduled-tick` task, daily line, weekly review, monthly check, due drafts; ran on the dev worker | Production key | P10 |
| Run budgets (7.4) | Step, token and time limits; a breach stops the job | — | — |
| Reports (7.6) | Daily line, weekly review, monthly check page, notices | Mail | Resend |
| Notifications (7.8) | Dedupe key, one notice per event | — | — |
| Rate limits (8.4) | Per brand and user, burst rejected | — | — |
| Onboarding (9.1) | Checklist on the brand page, next step | — | — |
| Settings (9.4) | Timezone, quiet hours, mail switch, JSON export, delete brand | — | — |
| Legal (9.7) | Terms, privacy, data deletion pages and footer links | Custom domain | Owner |
| Health (9.6) | `/api/health` route, backup notes | Restore drill | — |
| Publishing | Handoff only | X and LinkedIn apps (P9) | Platform approval |
| Mobile menu | Flat list, closes on tap and Escape; new pages checked at 390×844 with no horizontal overflow | Check on a real phone | — |
| Docs | 24 files, one vision | Keep in sync each step | — |

## In progress

Nothing is half built. The runtime work (2.4, 2.5, 3.5, 3.6, 4.5–4.7, 5.3, 5.4, 5.6, 6.1–6.7, 7.2–7.4, 7.6, 7.8, 8.2–8.4, 9.1–9.4, 9.6, 9.7) is written and passed `scripts/check-p11.ts`. The new pages were viewed in the browser at 1440 and 390 on 2026-12-16. The Trigger tasks `queue-drain` and `scheduled-tick` completed on the dev worker the same day. P9, the production Trigger key, Resend and the Sentry/PostHog keys are still missing.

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
| `CREDENTIAL_ENCRYPTION_KEY` | Set in `.env.local` on 2026-12-15. Add the same value to Vercel before a deploy |
| `TRIGGER_SECRET_KEY` (dev) | Set in `.env.local` |
| `TRIGGER_SECRET_KEY` (prod) | Needed before a production deploy |
| Resend, Sentry, PostHog | Empty |
| X, LinkedIn client IDs | Empty, app approval needed |

## Task board

Use `task-list.md` for the full list, `roadmap.md` for the order and `implementation-plan.md` for file-level detail. This board is the short form.

### Now

1. P9 Accounts: X and LinkedIn OAuth, then the publish path behind the same gate.
2. Add the production Trigger key and deploy `queue-drain` and `scheduled-tick`.

### Next

3. Resend mail for the weekly review and password reset.
4. Sentry and PostHog.
5. A restore drill from a Supabase backup.

### Done on 2026-12-16

- New pages viewed at 1440 and 390: autonomy, settings, reports, calendar, accounts, opportunities, strategy history, research follow-ups, draft calendar and metrics.
- `queue-drain` and `scheduled-tick` ran on the dev worker. `scheduled-tick` enqueued and drained `schedule_due` in one tick after a fix in `jobs.ts`.
- `scripts/check-p11.ts` passed 61 checks, `scripts/check-p8.ts` passed after the injection screen, and typecheck, lint and build passed.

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
| 2026-12-15 | A strategy save copies the old row into `strategy_versions` first | `database.md` |
| 2026-12-15 | A due draft asks for approval; it never claims a publish without an API | `reporting.md` |
| 2026-12-15 | A rejection writes a lesson memory; the plan leaves that topic out | `autonomy.md` |

## How to work here

1. Read this page, then `readiness.md`, then the phase you plan to touch.
2. Write the check before the code. The check is in `roadmap.md` or `testing.md`.
3. Keep one change per commit and use `type(scope): why`.
4. Run `npm run typecheck`, `npm run lint` and `npm run build` before a push.
5. Update this page, `readiness.md` and `task-list.md` when a phase moves.
6. Never print a secret. Keys go in `.env.local` and the Vercel dashboard.
7. No fake data. An example is labelled as an example.
8. Do not claim a publish, a mail or a metric that did not happen.

## Migrations

Run `node scripts/apply-migration.mjs <file>`. The direct database host is IPv6 only, so the script uses the session pooler in `eu-west-2`.

| File | Contents | Applied |
| --- | --- | --- |
| `0004_memory_and_drafts.sql` | Memory kind, source, confidence, topics, status; draft refs and checks | 2026-12-13 |
| `0005_research.sql` | `research_results` cache; people source, reason, topic | 2026-12-13 |
| `0006_draft_source_rows.sql` | `draft_source` allows `rows` | 2026-12-13 |
| `0007_agent_changes.sql` | Chat instruction and diff | 2026-12-13 |
| `0008_agent_runtime.sql` | Strategy versions, settings, permissions, queue, metrics, reports, rate events, schedule and reconnect columns | 2026-12-15 |

No new migration for memory edit. `superseded_by` is from `0004`.

## Checks that ran

| Check | Command | Result |
| --- | --- | --- |
| P7 search and fallback | `npx tsx scripts/check-p7.ts` | Phrase found; fallback cites the row; all checks pass; an unsourced number fails |
| P8 research | `npx tsx scripts/check-p8.ts` | 8 results; second call cached; 8 people with a source and a reason; watch ran twice with one search; page read shows 8 for the pillar; stage save and update work; a missing person is rejected |
| P12 chat | `npx tsx scripts/check-p12.ts <brandId> "RAG evaluations"` | Pillar added; next plan uses it; diff recorded |
| Runtime P8–P14 | `npx tsx scripts/check-p11.ts` | 61 checks passed on 2026-12-16: strategy versions, vault and reconnect, queue lease/retry/reclaim/pause, budget stop, gate ask/platform/quiet/limit/pause, earned autonomy, notice dedupe, injection log, rate limit, rejection lesson, source re-check, reports, metrics, follow-ups, opportunities, outreach, due runner, calendar |
| P8 research | `npx tsx scripts/check-p8.ts` | Pass on 2026-12-16 after the injection screen: live search, cache, people rows, stage save and watch cache |
| Typecheck | `npm run typecheck` | Pass, 2026-12-16 |
| Lint | `npm run lint` | 0 errors, 54 warnings, 2026-12-16; `.trigger/**` is ignored |
| Build | `npm run build` | Pass, 2026-12-16; new routes listed |
| Trigger worker | `npx trigger.dev@4.9.7 dev` | `queue-drain` success; `scheduled-tick` success, enqueued and drained `schedule_due` in one tick, 2026-12-16 |
| New pages | Browser at 1440 and 390 | Brand home, autonomy, settings, reports, calendar, accounts, opportunities, strategy, research, draft and handoff pages render; no horizontal overflow at 390; account page has no plain token |
| Keyboard | Browser on login | Tab order, labels and focus outline work; password reset and authenticated forms keep native controls |
| Memory page | Browser at 1440 | Rows, badges, search and remove shown |
| Research page | Browser at 1440 | Search form and shortlist with open links |
| Chat page | Browser at 1440 | Thread and instruction form shown |

Screenshots: `.preview/p7-memory.png`, `.preview/p8-research.png`, `.preview/p12-chat.png`.

## Update log

| Date | Change |
| --- | --- |
| 2026-12-16 | Landing: hero preview card replaced by generated abstract art; LandingMotion adds scroll flow to every section; copy, numbers and FAQ answers refreshed |
| 2026-12-16 | Browser pass at 1440 and 390 on the new pages; Trigger `queue-drain` and `scheduled-tick` ran on the dev worker; tick job time fixed; eslint ignores `.trigger`; check-p11 (61) and check-p8 reran |
| 2026-12-15 | Runtime batch: strategy versions, monthly check, rejection lesson, calendar and due runner, outreach, follow-ups, opportunities, token vault and reconnect, post metrics, autonomy gate and settings, durable queue, budgets, reports, notices, injection screen, rate limits, onboarding, settings, export, legal pages, health route, Trigger jobs |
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
