# Readiness assessment

Checked on 2026-12-12 against the repository, the live site and the database. Updated on 2026-12-16 after the browser pass and dev worker runs.

## Summary

| Question | Answer |
| --- | --- |
| Can the site build and deploy? | Yes. `npm run build` passes and the site is live at https://persona-smm.vercel.app. |
| Can a person sign up and log in? | Yes. Tested in the browser against the live Supabase project. |
| Can a person create a brand and finish a profile? | Yes. Brand create, profile save, source add, claim add and claim accept tested. |
| Can a person set a strategy? | Yes. Positioning, cadence, goals, audiences and the policy save to the database. |
| Can the agent plan and write? | Yes, with a limit. A weekly plan is built from saved facts. The draft path reads memory, cites its rows and runs five checks. The free model hit its 50-a-day limit on 2026-12-13, so the row fallback wrote the last draft. |
| Can a draft go through approval to handoff? | Yes. Draft, send for approval, approve or reject, copy, mark handed off. Tested against the live database. |
| Can a person see what happened? | Yes. `/activity` lists runs, requests, decisions, handoffs and audit rows, newest first, with time and result. |
| Can it publish? | No. No X or LinkedIn app is registered. Draft and handoff only. |
| Can it run in the background? | On a local dev worker. `queue-drain` and `scheduled-tick` completed on 2026-12-16. No production deploy yet. |
| Can it research? | Yes. A topic search returns sources, a second call reads the day cache, and a people search saved 8 profiles with a link and a reason. |
| Can a person redirect it in words? | Yes, for a clear set: focus, boundary, preference and goal. The change and its diff are saved. |
| Can it act on its own? | The gate, modes, permissions, limits, quiet hours, pause and audit rule work and passed checks. No public action can run automatically yet, because no X or LinkedIn publish API exists. |
| Is there fake data in the product? | No. Preview panels are labelled as example data. |

## By phase

| Phase | State | Note |
| --- | --- | --- |
| P0 Foundation | Done | Repo, app, landing, docs, env, deploy |
| P1 Design system | Done | Tokens, buttons, badges, cards, motion |
| P2 Auth and brands | Done | Email login, session, brand create, RLS |
| P3 Profile intake | Done | Sources, claims, summary, voice |
| P4 Strategy | Done | Saved per brand, version history, monthly check |
| P5 Planning and content | Done | Plan, draft, approval, handoff |
| P6 Activity | Done | One list, newest first |
| P7 Learning | Done | Memory search, context builder, model drafts, checks |
| P8 Research | Done | Tavily search, cache, people shortlist, pillar watch, follow-ups, opportunities, injection screen |
| P9 Accounts | Blocked on apps | Vault, reconnect, pause and UI done; OAuth needs owner apps |
| P10 Durable runs | Done on the dev worker; production proof blocked | Queue, lease, retry, budgets, pause, jobs; `queue-drain` and `scheduled-tick` ran in dev; needs the production Trigger key |
| P11 Autonomy engine | Done in code | Gate, modes, 11 permissions, limits, quiet hours, pause, earned autonomy |
| P12 Chat control | Done | One thread per brand; instruction writes a versioned row and shows the diff |
| P13 Reviews | Page done; mail blocked | Daily line, weekly review, monthly check; Resend key missing |
| P14 Launch hardening | Partly blocked | Settings, legal pages, health route, backup script done; Sentry, PostHog and domain open |

## Keys and services (2026-12-12)

| Service | State | Proof |
| --- | --- | --- |
| OpenRouter | Key valid, no credits | `/api/v1/key` returns the key with $99.79 allowance, but a paid call returns "Insufficient credits". A free model answers |
| Tavily | Live | A search returned results; `tvly search` works with the same key |
| Vercel env | Set | Four keys written to production, preview and development |
| Trigger.dev | Dev only | Project `proj_afxqwjiiaamzzmsdevbx`; `persona-check` returned success twice on the local worker |
| Supabase | Live, no key copy | Brand data and encrypted platform tokens only; model and search keys stay in env |

## Verified facts

- `npm run typecheck` and `npm run build` pass. Routes include plan, content and activity.
- Login works at `127.0.0.1:3000` and on Vercel.
- The plan page builds a week from a saved strategy: tasks with a reason, a platform and a due date.
- A task approval moves to `approved`; a draft goes `draft` → `in_review` → `approved` → `handoff` with an audit row per step.
- `/activity` merges plan runs, requests, decisions, audit rows and handoffs, newest first.
- RLS was tested with two accounts: one saw zero brands from the other.
- Page sections reveal on scroll with one shared observer; the first screen uses CSS only.
- The FAQ image is portrait (340 × 453) beside the questions in a 1040px row; checked at 1440.
- Node 24.15.0, Next 16.5.1, React 19.
- Memory search found a saved phrase (`zebra crossing lesson`) in the real database.
- The draft fallback cited its memory row and passed every check; an unsourced number failed the numbers check.
- A live research run returned 8 sources, a second call read the cache, and 8 people were saved with a source and a reason.
- "Focus on RAG evaluations this month" added a pillar, and the plan builder produced a task on it.
- The memory, research and chat pages rendered in the browser at 1440.

## Added on 2026-12-15

- Migration `0008_agent_runtime.sql` applied. 37 public tables exist; the backup script read 29 rows.
- `scripts/check-p11.ts` passed 60 checks on a temporary brand, then deleted it.
- `npm run typecheck`, `npm run lint` (0 errors) and `npm run build` passed. The build lists the new routes.
- `npm run dev` started on 127.0.0.1:3000. `GET /api/health` returned 200 with database `ok`.
- `node scripts/backup-data.mjs /tmp/...` wrote all public tables to one file.
- `CREDENTIAL_ENCRYPTION_KEY` was generated and written to `.env.local` without printing it. Add it to Vercel.
- A missing vault key refuses to store a token; a stored token does not appear in plain text.

## Added on 2026-12-16

- New pages were viewed in the browser at 1440 and 390 on a temporary brand: brand home, autonomy, settings, reports, calendar, accounts, opportunities, strategy history, research follow-ups, draft calendar and post metrics. No horizontal overflow at 390. The account page did not contain the plain token.
- `queue-drain` and `scheduled-tick` completed on the dev worker. The first tick enqueued a job after the drain clock, so the job stayed queued. Fixed in `jobs.ts` by setting `runAfter` to the tick time. The next tick enqueued 2 jobs and drained both in one run.
- `scripts/check-p11.ts` passed 61 checks on a temporary brand, then deleted it.
- `scripts/check-p8.ts` passed after the injection screen was added to research.
- `npm run typecheck`, `npm run lint` (0 errors, 54 warnings; `.trigger/**` ignored) and `npm run build` passed. `GET /api/health` returned 200 after the dev server restarted.
- Temporary check user, brand, queue rows and scripts were removed.

## Not verified

- The hourly schedule was not left to fire on its own; both tasks were triggered with the dev key.
- No restore drill was run; no second Supabase project exists.
- No custom domain is set.

- No model call ran through the app on 2026-12-13. The free model returned 429 (50-a-day limit), so only the row fallback ran. The model path itself was proven on 2026-12-12.
- No platform call ran. No app exists.
- No background job ran.
- No automated test suite exists.
- The site has not been checked on a real phone.

## Open items before a public launch

1. OpenRouter credits, so the paid models replace the free one.
2. X and LinkedIn developer apps, so publish is not always a manual handoff.
3. Trigger.dev, so the agent runs without a person on the page.
4. Sentry, PostHog and Resend.
5. A clean production database: test rows are gone, one real brand remains.
