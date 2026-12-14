# Readiness assessment

Checked on 2026-12-12 against the repository, the live site and the database.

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
| Can it run in the background? | On a local dev worker. Trigger.dev is installed and `persona-check` ran twice. No production deploy yet. |
| Can it research? | Yes. A topic search returns sources, a second call reads the day cache, and a people search saved 8 profiles with a link and a reason. |
| Can a person redirect it in words? | Yes, for a clear set: focus, boundary, preference and goal. The change and its diff are saved. |
| Can it act on its own? | Not yet. One mode exists in data; the permission gate is a later phase. |
| Is there fake data in the product? | No. Preview panels are labelled as example data. |

## By phase

| Phase | State | Note |
| --- | --- | --- |
| P0 Foundation | Done | Repo, app, landing, docs, env, deploy |
| P1 Design system | Done | Tokens, buttons, badges, cards, motion |
| P2 Auth and brands | Done | Email login, session, brand create, RLS |
| P3 Profile intake | Done | Sources, claims, summary, voice |
| P4 Strategy | Done | Saved per brand, no model call yet |
| P5 Planning and content | Done | Plan, draft, approval, handoff |
| P6 Activity | Done | One list, newest first |
| P7 Learning | Done | Memory search, context builder, model drafts, checks |
| P8 Research | Done | Tavily search, cache, people shortlist, pillar topic watch once a day |
| P9 Accounts | Blocked | X and LinkedIn apps, owner action |
| P10 Durable runs | Started | Dev worker runs `persona-check`; the real jobs are next |
| P11 Autonomy engine | Needs P9 and P10 | Permission model is specified |
| P12 Chat control | Done | One thread per brand; instruction writes a row and shows the diff |
| P13 Reviews | Needs P10 and Resend | Daily line and weekly review |
| P14 Launch hardening | Partly blocked | Sentry and PostHog keys |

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

## Not verified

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
