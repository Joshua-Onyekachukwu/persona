# Roadmap

Ten phases. Each one ends with something a person can try, and a check that proves it works.

| Phase | Name | Output | State |
| --- | --- | --- | --- |
| P0 | Foundation | Repo, app at root, landing page, docs, env, deploy | Done |
| P1 | Design system | Tokens, buttons, forms, cards, motion | Done |
| P2 | Auth and brands | Email login, session, brand creation, RLS | Done |
| P3 | Profile intake | Sources, claims, profile editor | Done |
| P4 | Memory | Memory items, full-text search | Not started |
| P5 | Strategy | Goals, audiences, positioning, autonomy policy | Done |
| P6 | Planning | Weekly plan and task generation | Done |
| P7 | Content | Drafts, versions, approval, handoff | Done for handoff |
| P8 | Platforms | X and LinkedIn connections | Needs developer apps |
| P9 | Background runs | Trigger.dev jobs, retries, reports | Needs key |
| P10 | Hardening | Sentry, PostHog, rate limits, audit review | Needs keys |

Detail for each remaining phase is in `implementation-plan.md`.

## Order rules

- P0 must be green before P2. A build you cannot deploy is not a foundation.
- P2 must be complete before any table with user data is written.
- P6 needs P3 and P5. A plan without a profile and a goal is a guess.
- P8 starts only after the developer apps are approved. Until then, P7 ends at `handoff`.
- P9 needs P7, because a job with nothing to run is noise.

## After v1

- Billing and plans.
- Second user role (reviewer).
- More platforms (Bluesky, Mastodon, personal site).
- Memory quality: embeddings and reranking.
- A public read-only profile page.

## Not planned

Bulk engagement, auto-follow, auto-DM, scraping private data, or any automation a platform forbids.
