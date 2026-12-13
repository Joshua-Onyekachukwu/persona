# Project tracker

The one page to read before you work, and to update after you work. Any agent or person can pick up from here. Last updated: 2026-12-12.

## Where we are

| Area | State | Next action | Blocked by |
| --- | --- | --- | --- |
| Landing site | Live, honest copy, portrait FAQ art | Copy for the autonomous vision | — |
| Auth and brands | Working, RLS tested | — | — |
| Profile and claims | Working | Memory UI (P7) | — |
| Strategy and goals | Working | Strategy version history | — |
| Weekly plan | Rule plan works, model path wired | Model draft and checks (P7) | OpenRouter credits for paid models |
| Content and approval | Draft, request, decision, handoff | Model-written drafts | OpenRouter credits |
| Activity page | Working, newest first | Permission and rule column (P11) | — |
| Background runs | Trigger.dev dev worker runs `persona-check` (two runs, 48ms and 45ms) | Real jobs: `weekly-plan`, `queue-drain` (P10) | Production secret key for `trigger deploy` |
| Research | Tavily key live, CLI works | Provider and cache (P8) | — |
| Autonomy engine | Specified in `autonomy.md` | Gate and settings (P11) | Needs P9 and P10 |
| Chat control | Planned in `journeys.md` | Thread and diff (P12) | — |
| Reports | Planned in `reporting.md` | Weekly builder (P13) | Needs P10 and Resend |
| Publishing | Handoff only | X and LinkedIn apps (P9) | Platform approval |
| Mobile menu | Flat list, sign in, get started, closes on tap and Escape; checked at 390×844 | Check on a real phone | — |
| Docs | 24 files, one vision | Keep in sync each step | — |

## In progress

Nothing is half built. The next build step is P7: memory search, the context builder and the model draft.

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
| `OPENROUTER_API_KEY` | Set. Account has no credits; free model in use |
| `TAVILY_API_KEY` | Set. Live search verified |
| `TRIGGER_SECRET_KEY` (dev) | Set in `.env.local` |
| `TRIGGER_SECRET_KEY` (prod) | Needed before a production deploy |
| Resend, Sentry, PostHog | Empty |
| X, LinkedIn client IDs | Empty, app approval needed |

## Task board

Use `task-list.md` for the full list, `roadmap.md` for the order and `implementation-plan.md` for file-level detail. This board is the short form.

### Now

1. P7 Learning: `buildBrandContext`, memory search, memory UI, model draft, draft checks.
2. P8 Research: Tavily provider, cache, people discovery.
3. P12 Chat control: one thread, instruction becomes a diff.

### Next

4. P9 Accounts: X and LinkedIn OAuth, token vault, reconnect.
5. P10 Durable runs: queue table, Trigger.dev jobs, retries, pause.
6. P11 Autonomy gate and settings.
7. P13 Weekly review page and mail.
8. P14 Hardening: Sentry, PostHog, settings, legal, backups.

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

## How to work here

1. Read this page, then `readiness.md`, then the phase you plan to touch.
2. Write the check before the code. The check is in `roadmap.md` or `testing.md`.
3. Keep one change per commit and use `type(scope): why`.
4. Run `npm run typecheck` and `npm run build` before a push.
5. Update this page, `readiness.md` and `task-list.md` when a phase moves.
6. Never print a secret. Keys go in `.env.local` and the Vercel dashboard.
7. No fake data. An example is labelled as an example.
8. Do not start P11 before P9 and P10. The gate needs a real publish path and real runs.

## Update log

| Date | Change |
| --- | --- |
| 2026-12-12 | Trigger.dev 4.9.7 installed, `persona-check` ran twice in dev |
| 2026-12-12 | Mobile menu checked at 390×844; theme toggle hidden while the menu is open |
| 2026-12-12 | Mobile menu rebuilt: flat links, sign in, get started, Escape to close |
| 2026-12-12 | OpenRouter and Tavily keys set; Tavily verified |
| 2026-12-12 | Vision, autonomy, memory, research, reporting, security and testing docs written |
| 2026-12-12 | FAQ art changed to a portrait frame |
