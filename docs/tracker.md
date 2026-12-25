# Project tracker

The one page to read before you work, and to update after you work. Any agent or person can pick up from here. Last updated: 2026-12-25.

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
| Calendar (3.6) | Schedule a draft, due runner checks the draft, runs the gate and publishes through a connected account or asks for approval; hourly job | Live proof with app keys | Owner apps |
| Research (P8) | Tavily search, 24h cache, people shortlist, stage, next step, pillar watch, injection screen (8.3) | — | — |
| Follow-ups (4.6) | People with no touch for 10 days, log a touch | — | — |
| Opportunities (4.7) | Source, reason, pillar, status | — | — |
| Outreach (4.5) | Message draft waits for approval; never sent by the agent | Send API | P9 |
| Chat control (P12) | Instruction writes a memory or a versioned pillar change, diff shown | More instruction kinds | — |
| Activity page | Working, newest first | — | — |
| Token vault (5.3) | AES-256-GCM for access and refresh tokens, key from env, no plain token in a row or log; OAuth start and callback for X and LinkedIn | — | — |
| Reconnect (5.4) | Dead token or rejected refresh clears both tokens, status `needs_reconnect`, one notice | — | — |
| Post metrics (5.6) | Manual numbers on a handed off or published draft; published drafts store the post URL | API capture | — |
| Autonomy (P11) | Mode, 11 permissions, limits, quiet hours, pause, audit rule, earned autonomy, publish path behind the gate | — | — |
| Durable queue (7.2) | Lease, reclaim, retry with backoff, budget stop, pause and resume; `queue-drain` ran on the dev worker | Production deploy (blocked: Trigger.dev card check) | P10 |
| Schedules (7.3) | Hourly `scheduled-tick` task, daily line, weekly review, monthly check, due drafts; ran on the dev worker | Production deploy (blocked: Trigger.dev card check) | P10 |
| Run budgets (7.4) | Step, token and time limits; a breach stops the job | — | — |
| Reports (7.6) | Daily line, weekly review, monthly check page, notices | Mail on hold | Resend deferred |
| Notifications (7.8) | Dedupe key, one notice per event | — | — |
| Rate limits (8.4) | Per brand and user, burst rejected | — | — |
| Onboarding (9.1) | Checklist on the brand page, next step; profile assistant fills summary, voice notes, sources, proposed claims and boundary memory from a few details and public links (portfolio pages and GitHub profiles are read; LinkedIn and X links are saved but not read) | — | — |
| Settings (9.4) | Timezone, quiet hours, mail switch, JSON export, delete brand | — | — |
| Legal (9.7) | Terms, privacy, data deletion pages and footer links | Custom domain | Owner |
| Health (9.6) | `/api/health` route, backup notes | Restore drill | — |
| Publishing (P9) | OAuth connect, token refresh, publish on X and LinkedIn behind the gate, reconnect on 401; tested against a local mock; handoff stays as fallback | Live connect and post test (callback URLs added) | X app needs a Project; LinkedIn products to confirm |
| Mobile menu | Flat list, closes on tap and Escape; new pages checked at 390×844 with no horizontal overflow | Check on a real phone | — |
| Docs | 24 files, one vision | Keep in sync each step | — |

## In progress

Nothing is half built. The runtime work (2.4, 2.5, 3.5, 3.6, 4.5–4.7, 5.3, 5.4, 5.6, 6.1–6.7, 7.2–7.4, 7.6, 7.8, 8.2–8.4, 9.1–9.4, 9.6, 9.7) is written and passed `scripts/check-p11.ts`. P9 OAuth, token refresh and publish are written and passed `scripts/check-p9.ts` against a local mock server. Onboarding link reading passed 39 checks in `scripts/check-onboarding.ts`, including a shared time budget for slow links. The Trigger.dev dev worker runs on project `proj_frdruycwigupvgpvswaf`; production env vars are set, and the prod deploy is blocked by the Trigger.dev card check. X and LinkedIn app keys and callback URLs are saved; a live connect test is next. X API v2 still returned 403 on 2026-12-25 until the app is attached to a Project. Resend, Sentry and PostHog are on hold for now.

## Running processes

| Process | Command | Port |
| --- | --- | --- |
| Next dev | `npm run dev` | 127.0.0.1:3000 |
| Trigger.dev dev | `npx trigger.dev@latest dev` (project `proj_frdruycwigupvgpvswaf`) | none |

Both run in the background. Stop one before you change its config.

## Keys and services

| Key | State |
| --- | --- |
| Supabase URL, keys | Set, live |
| `OPENROUTER_API_KEY` | Set. Account has no credits; the free model hit its 50-a-day limit on 2026-12-13 and returned 429 |
| `TAVILY_API_KEY` | Set. Live search and people discovery verified |
| `CREDENTIAL_ENCRYPTION_KEY` | Set in `.env.local` and Vercel, 2026-12-25 |
| `TRIGGER_SECRET_KEY` (dev) | Set in `.env.local` for project `proj_frdruycwigupvgpvswaf`, 2026-12-25 |
| Trigger.dev prod env vars | Set on 2026-12-25 (Supabase, encryption key, OpenRouter, Tavily, X and LinkedIn) |
| `TRIGGER_SECRET_KEY` (prod) | Needed after the prod deploy; add it to Vercel production |
| Resend, Sentry, PostHog | On hold (owner decision, 2026-12-25); empty |
| X client ID and secret | Set in `.env.local` and Vercel, 2026-12-25. X API v2 returns 403 until the app is attached to a Project; live connect test pending |
| LinkedIn client ID and secret | Set in `.env.local` and Vercel, 2026-12-25. App is owned by a company page; it posts as the approving member; live connect test pending |

## Task board

Use `task-list.md` for the full list, `roadmap.md` for the order and `implementation-plan.md` for file-level detail. This board is the short form.

### Now

1. Attach the X app to a Project in the X developer portal. Callback URLs are added; run a live connect and post test with test accounts.
2. Add a card on file in Trigger.dev (org `ORQ8`) to unlock deploy, deploy to production, then create the Production key and add it to Vercel as `TRIGGER_SECRET_KEY`.

### Next

3. A restore drill from a Supabase backup.
4. A custom domain.
5. OpenRouter credits for paid models.

Resend, Sentry and PostHog are on hold for now (owner decision, 2026-12-25).

### Done on 2026-12-25

- Onboarding profile assistant: a few details and public links fill the summary, voice notes, sources, proposed claims and boundary memory.
- Onboarding link reading: public pages and GitHub profiles are read through the public GitHub API under one 15 s budget; LinkedIn and X links are saved but not fetched; local and private addresses are refused; page text is scanned for prompt injection and a flagged page is logged and dropped. `scripts/check-onboarding.ts` passed 39 checks against a local mock.
- Onboarding review: a slow link stops at the shared 15 s budget (a test with a 1.5 s budget returned in about 1.5 s and kept the other link); the model stops at 25 s; the page sets `maxDuration = 60`; a flagged page no longer reaches the GitHub facts path or stores its text.
- Vercel production `NEXT_PUBLIC_APP_URL` set to `https://persona-smm.vercel.app`. Trigger.dev prod env vars set; prod deploy blocked by the card check.
- Commit `c30b773` pushed to `main`; Vercel production deploy READY. Production checks: health 200 (vault configured, trigger missing); onboarding live in 13 s read GitHub and example.com and skipped LinkedIn; accounts page and both OAuth start routes returned the production callback URLs; publish stopped an uncited draft with `checks_failed` and returned `no_account` for a person-authored draft with no connected account. Temporary user and draft deleted. A live connect and a real post still need the X app in a Project and test account logins.
- P9: migration 0009 added encrypted refresh tokens and `external_id`; OAuth start and callback for X and LinkedIn; refresh sweep and refresh before publish; publish path behind the draft checks and the permission gate; approval triggers publish; Publish button on approved drafts; due runner publishes or asks; reconnect clears both tokens. `scripts/check-p9.ts` passed 38 checks against a local mock server.
- Trigger.dev moved to project `proj_frdruycwigupvgpvswaf`; packages pinned to `4.9.10`; the dev worker was ready and `persona-check` completed.
- X and LinkedIn app keys saved in `.env.local`; client secrets and the encryption key added to Vercel. X API v2 returned 403 until the app is attached to a Project.
- Sentry, PostHog and Resend put on hold by owner decision.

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
| 2026-12-25 | Onboarding reads public links; LinkedIn and X links are saved but not read | `decisions.md` |
| 2026-12-25 | Sentry, PostHog and Resend are on hold | `decisions.md` |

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
| `0009_oauth_tokens.sql` | `connected_accounts` refresh token columns and `external_id` | 2026-12-25 |

No new migration for memory edit. `superseded_by` is from `0004`.

## Checks that ran

| Check | Command | Result |
| --- | --- | --- |
| Onboarding fill | `npx tsx scripts/check-onboarding.ts` | 36 checks passed on 2026-12-25: public page and GitHub link reading, LinkedIn skip, private address refusal, injection screen, direct fill, model reply parser, sources and links, proposed claims, boundary memory, duplicate skip, live path fallback |
| P9 OAuth and publish | `npx tsx scripts/check-p9.ts` | 38 checks passed on 2026-12-25 against a local mock: PKCE and state cookie, X and LinkedIn exchange, encrypted access and refresh tokens, X and LinkedIn publish, duplicate guard, gate blocks, rate limit, refresh sweep, refresh rotation, reconnect clears both tokens, due runner stays honest |
| P7 search and fallback | `npx tsx scripts/check-p7.ts` | Phrase found; fallback cites the row; all checks pass; an unsourced number fails |
| P8 research | `npx tsx scripts/check-p8.ts` | 8 results; second call cached; 8 people with a source and a reason; watch ran twice with one search; page read shows 8 for the pillar; stage save and update work; a missing person is rejected |
| P12 chat | `npx tsx scripts/check-p12.ts <brandId> "RAG evaluations"` | Pillar added; next plan uses it; diff recorded |
| Runtime P8–P14 | `npx tsx scripts/check-p11.ts` | 61 checks passed on 2026-12-16: strategy versions, vault and reconnect, queue lease/retry/reclaim/pause, budget stop, gate ask/platform/quiet/limit/pause, earned autonomy, notice dedupe, injection log, rate limit, rejection lesson, source re-check, reports, metrics, follow-ups, opportunities, outreach, due runner, calendar |
| P8 research | `npx tsx scripts/check-p8.ts` | Pass on 2026-12-16 after the injection screen: live search, cache, people rows, stage save and watch cache |
| Typecheck | `npm run typecheck` | Pass, 2026-12-25 |
| Lint | `npm run lint` | 0 errors, 54 warnings, 2026-12-16; `.trigger/**` is ignored. Changed onboarding files: 0 errors on 2026-12-25 |
| Build | `npm run build` | Pass, 2026-12-25; `/dashboard/brands/[id]/onboarding` route listed |
| Trigger worker | `npx trigger.dev@latest dev` | New project `proj_frdruycwigupvgpvswaf`, CLI 4.9.10; worker ready and `persona-check` completed on 2026-12-25. Earlier worker ran `queue-drain` and `scheduled-tick` on 2026-12-16 |
| New pages | Browser at 1440 and 390 | Brand home, autonomy, settings, reports, calendar, accounts, opportunities, strategy, research, draft and handoff pages render; no horizontal overflow at 390; account page has no plain token |
| Keyboard | Browser on login | Tab order, labels and focus outline work; password reset and authenticated forms keep native controls |
| Memory page | Browser at 1440 | Rows, badges, search and remove shown |
| Research page | Browser at 1440 | Search form and shortlist with open links |
| Chat page | Browser at 1440 | Thread and instruction form shown |

Screenshots: `.preview/p7-memory.png`, `.preview/p8-research.png`, `.preview/p12-chat.png`.

## Update log

| Date | Change |
| --- | --- |
| 2026-12-25 | Onboarding link reading: public pages and GitHub public API; LinkedIn and X saved but not read; private addresses refused; injection screen; 36 checks passed. Credentials saved in `.env.local` (X, LinkedIn, Trigger dev key) and Vercel. Trigger.dev moved to `proj_frdruycwigupvgpvswaf`, packages 4.9.10, `persona-check` completed. Sentry, PostHog and Resend on hold |
| 2026-12-25 | P9 OAuth and publish: X PKCE and LinkedIn OAuth start and callback routes, encrypted refresh token storage (migration 0009), token refresh sweep and pre-publish refresh, publish path behind checks and gate, approval triggers publish, Publish button, reconnect clears both tokens, mock-server check script |
| 2026-12-25 | Onboarding profile assistant: `/onboarding` page and form for personal, company and community brands; writes summary, voice notes, answer source, link sources, proposed claims and boundary memory; model path with direct fallback; `check-onboarding.ts` passed 22 checks |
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
