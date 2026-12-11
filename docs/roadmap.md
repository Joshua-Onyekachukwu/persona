# Roadmap

Ten phases. Each one ends with something a person can try, and a check that proves it works.

| Phase | Name | Output | Done when |
| --- | --- | --- | --- |
| P0 | Foundation | Repo, app at root, landing page, docs, env, CI | `npm run build` passes, Vercel preview is live |
| P1 | Design system | Tokens, buttons, forms, cards as documented primitives | A checklist page renders every primitive in light and dark |
| P2 | Auth and brands | Email login, session, brand creation, RLS | A user can sign up, make two brands, and sees no data across them |
| P3 | Profile intake | Sources, claims, profile editor | A claim can only be accepted with a source |
| P4 | Memory | Memory items, full-text search | Agent context returns relevant items for a test query |
| P5 | Strategy | Goals, audiences, positioning, autonomy policy | A brand has a saved strategy in one screen |
| P6 | Planning | Weekly plan and task generation | A plan is generated and each task can be approved |
| P7 | Content | Drafts, versions, approval, handoff | A draft reaches `approved` and then `published` or `handoff` |
| P8 | Platforms | X, LinkedIn, GitHub connections | A real call to each open API succeeds with a test account |
| P9 | Background runs | Trigger.dev jobs, retries, reports | A scheduled job runs in production and logs a result |
| P10 | Hardening | Sentry, PostHog, rate limits, audit review | An error reaches Sentry, a funnel reaches PostHog |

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
