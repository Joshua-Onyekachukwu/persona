# Readiness assessment

Checked on 2026-12-12 against the repository, the live site and the database.

## Summary

| Question | Answer |
| --- | --- |
| Can the site build and deploy? | Yes. `npm run build` passes and the site is live at https://persona-smm.vercel.app. |
| Can a person sign up and log in? | Yes. Tested in the browser against the live Supabase project. |
| Can a person create a brand and finish a profile? | Yes. Tested: brand create, profile save, source add, claim add and claim accept. |
| Can a person set a strategy? | Yes. Positioning, cadence, goals, audiences and the publish policy save to the database. |
| Can the agent plan and write? | Yes, from saved facts. A weekly plan is built from the goal, pillars, cadence, audiences and accepted claims. Model briefs switch on when a model key exists. |
| Can a draft go through approval to handoff? | Yes. Draft, send for approval, approve or reject, copy, mark handed off. Tested against the live database. |
| Can a person see what happened? | Yes. The activity page lists plan runs, approval requests, decisions, handoffs and audit rows, newest first, with time and result. |
| Can it publish? | No. No X or LinkedIn app is registered. Draft and handoff only. |
| Can it run in the background? | Not yet. No Trigger.dev key. |
| Is there fake data in the product? | No. Preview panels are labelled as example data. |

## By phase

| Phase | State | Note |
| --- | --- | --- |
| P0 Foundation | Done | Repo, app, landing, docs, env, deploy |
| P1 Design system | Done | Tokens, buttons, badges, cards, motion |
| P2 Auth and brands | Done | Email login, session, brand create, RLS |
| P3 Profile intake | Done | Sources, claims, summary, voice |
| P4 Memory | Not started | Tables exist, no search or UI |
| P5 Strategy | Done | Saved per brand, no model call yet |
| P6 Planning | Done | Rule plan from saved rows; model briefs when a key exists |
| P7 Content | Done for handoff | Draft, version, approval record, copy, handoff. API publish needs P8 |
| P8 Platforms | Blocked | X and LinkedIn apps, owner action |
| P9 Jobs | Blocked | Trigger.dev key |
| P10 Hardening | Blocked | Sentry, PostHog, Resend keys; the activity and audit view is built |

## Verified facts

- `npm run typecheck` passes with no errors.
- `npm run build` passes. Routes: marketing, login, signup, dashboard, brand, profile, strategy, plan, content, activity.
- Login works in the browser at `127.0.0.1:3000` and on Vercel.
- A strategy saved in the browser appears in `brand_strategies` for that brand.
- The plan page builds a week from that strategy: 3 tasks with a reason, a platform and a due date. The row lands in `weekly_plans` and `plan_tasks`.
- A task approval moves to `approved`, and the plan shows a link to write the draft.
- A draft goes `draft` → `in_review` → `approved` → `handoff`. The approval request and the decision are both stored, and the plan task closes to `done`.
- `/content` lists every draft with its status and version.
- `audit_logs` records `approval_requested`, `draft_approved` and `manual_handoff` through the service role.
- `/activity` merges `agent_activity`, `approval_requests`, `approval_decisions`, `audit_logs` and handed-off drafts into one list, newest first.
- Row level security was tested with two accounts: one account saw zero brands from the other.
- Dark and light themes work on the marketing site and the dashboard.
- Page sections reveal on scroll with one shared IntersectionObserver; the markup is identical on the server and the client, so hydration is clean.
- Node 24.15.0, npm 11.12.1, Next 16.5.1, React 19.

## Test data cleanup (2026-12-12)

Removed from the live project:

- Auth user `persona.test.one@example.com`. Its brand `Joshua — Platform Engineering` and every row under it went with it: strategy, `test goal`, accepted claim, plan, tasks, draft, approval and audit rows.
- Auth user `persona.test.two@example.com`. It owned no brand.
- Brand `Joshua Onyekachukwu` (`7ed476bc…`), an empty duplicate, owned by `semekjoshua@gmail.com`.

No row with `test` in a strategy, goal or plan field remains. The project now holds real accounts only, one brand, and no plan or content rows.

## Not verified

- No model call, platform call or background job has run.
- The site has not been checked on a real phone.
- No automated test suite exists yet.

## Open items before a public launch

1. Model key and model IDs, so plans and drafts are real.
2. X and LinkedIn developer apps, so publish is not always a manual handoff.
3. Trigger.dev, so the weekly plan runs without a person opening the page.
4. Sentry, PostHog and Resend for errors, funnel and mail.
5. A clean production database. Test rows are gone; see the cleanup note below.
