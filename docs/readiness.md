# Readiness assessment

Checked on 2026-12-12 against the repository, the live site and the database. Updated on 2026-12-25 after link reading, credentials and the new Trigger.dev dev worker.

## Summary

| Question | Answer |
| --- | --- |
| Can the site build and deploy? | Yes. `npm run build` passes and the site is live at https://persona-smm.vercel.app. |
| Can a person sign up and log in? | Yes. Tested in the browser against the live Supabase project. |
| Can a person create a brand and finish a profile? | Yes. Brand create, profile save, source add, claim add and claim accept tested. The Profile assistant fills summary, voice notes, sources, proposed claims and boundary memory from details and public links (portfolio pages and GitHub profiles are read; LinkedIn and X links are saved but not read); the model path has a direct fallback. |
| Can a person set a strategy? | Yes. Positioning, cadence, goals, audiences and the policy save to the database. |
| Can the agent plan and write? | Yes, with a limit. A weekly plan is built from saved facts. The draft path reads memory, cites its rows and runs five checks. The free model hit its 50-a-day limit on 2026-12-13, so the row fallback wrote the last draft. |
| Can a draft go through approval to handoff? | Yes. Draft, send for approval, approve or reject, copy, mark handed off. Tested against the live database. |
| Can a person see what happened? | Yes. `/activity` lists runs, requests, decisions, handoffs and audit rows, newest first, with time and result. |
| Can it publish? | The path is built: OAuth connect, token refresh and post through X or LinkedIn behind the permission gate, with handoff as fallback. It passed checks against a local mock server. X and LinkedIn app keys and callback URLs are saved; no real connect or post has run yet. X API v2 returned 403 until the app is attached to a Project. |
| Can it run in the background? | On a local dev worker. `queue-drain` and `scheduled-tick` completed on 2026-12-16, and `persona-check` completed on project `proj_frdruycwigupvgpvswaf` on 2026-12-25. Production env vars are set; the prod deploy is blocked by the Trigger.dev card check. |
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
| P9 Accounts | Built; keys saved, live test pending | Vault with access and refresh tokens, OAuth start and callback, refresh sweep, publish path, reconnect and UI done; tested with a local mock; keys saved in `.env.local` and Vercel; live proof needs a connect test |
| P10 Durable runs | Done on the dev worker; production deploy blocked | Queue, lease, retry, budgets, pause, jobs; new Trigger.dev project `proj_frdruycwigupvgpvswaf`, `persona-check` ran in dev; prod env vars set; deploy needs a card on file in Trigger.dev |
| P11 Autonomy engine | Done in code | Gate, modes, 11 permissions, limits, quiet hours, pause, earned autonomy |
| P12 Chat control | Done | One thread per brand; instruction writes a versioned row and shows the diff |
| P13 Reviews | Page done; mail on hold | Daily line, weekly review, monthly check; Resend deferred by owner |
| P14 Launch hardening | Partly blocked | Settings, legal pages, health route, backup script done; Sentry and PostHog on hold; domain and restore drill open |

## Keys and services (2026-12-25)

| Service | State | Proof |
| --- | --- | --- |
| OpenRouter | Key valid, no credits | `/api/v1/key` returns the key with $99.79 allowance, but a paid call returns "Insufficient credits". A free model answers |
| Tavily | Live | A search returned results; `tvly search` works with the same key |
| Vercel env | Set | Supabase, OpenRouter, Tavily, app URL, encryption key, X client ID/secret and LinkedIn client ID/secret; the last five added on 2026-12-25 |
| Trigger.dev | Dev only; prod deploy blocked | Project `proj_frdruycwigupvgpvswaf`, CLI and packages 4.9.10; dev worker ready and `persona-check` completed on 2026-12-25; prod env vars set; deploy stopped at the card check for org `ORQ8` |
| X app | Keys and callback saved; API check failed | Client ID/secret, bearer token and user tokens set in `.env.local`. `GET /2/users/me` returned 403 on 2026-12-25: the app must be attached to a Project in the X developer portal |
| LinkedIn app | Keys saved; untested | Client ID/secret set in `.env.local` and Vercel. The app belongs to a company page. OAuth and `w_member_social` post path not yet tested live |
| Sentry, PostHog, Resend | On hold | Deferred by owner on 2026-12-25; keys stay empty |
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

## Added on 2026-12-25 (P9 OAuth and publish)

- Migration `0009_oauth_tokens.sql` applied: encrypted refresh token columns and `external_id` on `connected_accounts`.
- X OAuth 2.0 PKCE start and callback at `/api/accounts/x/start` and `/api/accounts/x/callback`; LinkedIn OAuth start and callback at `/api/accounts/linkedin/start` and `/api/accounts/linkedin/callback`. State and PKCE verifier live in a short-lived httpOnly cookie; the callback checks the signed-in user owns the brand.
- Tokens save encrypted. A rejected token or rejected refresh clears both tokens, sets `needs_reconnect` and sends one notice. The hourly `schedule_due` job refreshes tokens that expire within the hour; publish refreshes an expired token before posting.
- Publish path runs the draft checks and the permission gate, then posts through the account. Approval on a draft triggers publish; a Publish button exists for an approved draft; the due runner publishes an auto-gated post or asks. Without keys or an account, the draft stays approved for handoff.
- `scripts/check-p9.ts` passed 38 checks on a temporary brand against a local mock provider, then deleted the brand. Real X and LinkedIn endpoints were not called.

## Added on 2026-12-25

- Profile assistant at `/dashboard/brands/<id>/onboarding` for personal, company and community brands. It saves the answers as a source, saves each link as a URL source, writes the summary and voice notes, proposes claims and adds boundary memory rows. A second run skips duplicates.
- `scripts/check-onboarding.ts` passed 22 checks on two temporary brands, then deleted both. The free model did not answer during the check (limit or network), so the live path used the direct fallback; the model reply parser was tested with a saved reply.
- `npm run typecheck` passed. ESLint on the changed files had 0 errors.

## Not verified

- The hourly schedule was not left to fire on its own; both tasks were triggered with the dev key.
- No restore drill was run; no second Supabase project exists.
- No custom domain is set.

- No model call ran through the app on 2026-12-13. The free model returned 429 (50-a-day limit), so only the row fallback ran. The model path itself was proven on 2026-12-12.
- No platform call ran. No app exists.
- No background job ran.
- No automated test suite exists.
- The site has not been checked on a real phone.

## Added on 2026-12-25 (links, credentials and Trigger.dev)

- Onboarding reads up to 5 public links: normal HTML pages and GitHub profiles through the public GitHub API. LinkedIn, X, Instagram, Facebook and TikTok links are saved without fetching. Local and private addresses are refused and every redirect is checked again. Page text is scanned for prompt injection before it reaches the model.
- `scripts/check-onboarding.ts` passed 36 checks on temporary brands against a local mock server, then deleted them. Each URL source keeps the page text or GitHub text; a LinkedIn link has no scraped text. After the review fix it passed 39 checks, including a slow link that stops at the shared budget and a flagged page that stores no text.
- The onboarding page was viewed in the browser at 1440 and 390 after the copy change: the link hints show, and there is no horizontal overflow at 390. The temporary user was removed.
- Trigger.dev project changed to `proj_frdruycwigupvgpvswaf`; `@trigger.dev/sdk` and `@trigger.dev/build` pinned to `4.9.10`. The dev worker was ready and `persona-check` completed (`run_06hauioaipvpuijuvfh16p8ma2`, CLI) on 2026-12-25.
- X and LinkedIn app keys saved in `.env.local`; encryption key, X client ID/secret and LinkedIn client ID/secret also added to Vercel for production, preview and development.
- X API v2 check returned 403 for the saved bearer token and user access token: the X app belongs to no Project yet. No token was printed. The check on 2026-12-25 after the callback URL was added still returned 403.
- Sentry, PostHog and Resend are on hold for now (owner decision).

## Added on 2026-12-25 (review and production setup)

- Onboarding link reading now has one 15 s deadline for all links (8 s per request, bounded DNS lookup, bounded redirects and GitHub calls). The model call stops at 25 s and the onboarding page sets `maxDuration = 60`. A slow link stops at the deadline and is reported as not read.
- A page flagged for prompt injection is logged, then its text and facts are dropped before the model, the claims path and the saved source.
- `scripts/check-onboarding.ts` passed 39 checks against a local mock server, then deleted both temporary brands. The slow-link check returned in about 1.5 s with a 1.5 s budget.
- `npm run typecheck`, ESLint on the changed files (0 errors, 5 warnings in the check script) and `npm run build` passed.
- Vercel production `NEXT_PUBLIC_APP_URL` set to `https://persona-smm.vercel.app` on 2026-12-25; it was not the production URL before.
- Trigger.dev production environment variables set with `trigger.dev env set --env prod` on 2026-12-25. `trigger.dev deploy --env prod` built and uploaded the code, then stopped at billing: org `ORQ8` needs a card on file to unlock the free tier deploy credits. No production task has run yet.
- Production deploy for commit `c30b773` reached READY (`dpl_HPaxxYZcS96nGP7aqxDsJwNJT6vV`). `GET https://persona-smm.vercel.app/api/health` returned 200 with database `ok`, vault `configured`, search `configured`, model `configured` and trigger `missing` (no production key in Vercel yet).
- Live onboarding on production with a temporary user and brand: the form finished in 13 seconds. It read the GitHub profile (633 characters) and `https://example.com` (156 characters), saved the LinkedIn link with no text, added 6 proposed claims and 1 boundary row with the links as sources, and reported 2 links read and 1 not read. The free model did not answer, so the direct path ran.
- Accounts page on production showed both Connect buttons and the production callback URLs. X start returned 307 to `https://x.com/i/oauth2/authorize` with the production callback and `tweet.read tweet.write users.read offline.access`; LinkedIn start reached the LinkedIn authorize page with the production callback and `openid profile w_member_social`. No live connect finished: the X app is not attached to a Project and no test account signed in.
- Publish on production: an approved draft without a cited source stopped with `checks_failed`; the same draft set to the person's own words with no connected account returned `no_account` and the right message. No real post was sent.
- The temporary user, brand and draft were deleted.

## Open items before a public launch

1. OpenRouter credits, so the paid models replace the free one.
2. Attach the X app to a Project; callback URLs are added; run a live connect and post test.
3. Add a card on file in Trigger.dev, deploy `queue-drain`, `scheduled-tick` and `persona-check` to production, then create the Production key and add it to Vercel.
4. Restore drill from a Supabase backup and a custom domain.
5. A clean production database: test rows are gone, one real brand remains.

Sentry, PostHog and Resend are on hold for now (owner decision, 2026-12-25).
