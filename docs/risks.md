# Risks and open decisions

## Risks

| # | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| R1 | X search needs a paid tier | Discovery on X is limited | Manual search and handoff stay first class |
| R2 | LinkedIn blocks people search and messaging | Two product promises weaken | Plan tasks adapt; the UI says "manual" where the API is closed |
| R3 | Platform rules change | A feature can break without a code change | `platform_capabilities` is data, checked per release |
| R4 | Agent writes something wrong or off-brand | Reputation damage | Approval gate, source-linked claims, draft review |
| R5 | Token leak | Account takeover | AES-256-GCM at rest, server-only access, audit log, revoke flow |
| R6 | Runaway model cost | Bill shock | Per-run token and step budgets, cheap model default |
| R7 | Brand data crossing | Trust loss, legal risk | `brand_id` on every row, RLS, tests for isolation |
| R8 | Background job fails silently | Plan looks alive but does nothing | `task_runs` status, notification on failure, weekly report |
| R9 | One developer, many moving parts | Slow delivery | Phase gates, no phase starts before its check passes |
| R10 | Vercel and Supabase free tiers sleep or limit | Demo downtime | Accept for review, upgrade before beta |

## Open decisions

| # | Decision | Options | Current lean |
| --- | --- | --- | --- |
| D1 | Memory search | Postgres full-text vs pgvector | Full-text first; add pgvector when quality is the bottleneck |
| D2 | Repo layout | App at root vs `apps/web` | App at root; one route tree |
| D3 | Rate limiting | Upstash Redis vs Postgres table | Postgres for v1, Upstash when jobs need it |
| D4 | Model split | One model vs fast plus reasoning | Two: cheap drafts, stronger planning |
| D5 | Email provider | Resend vs Supabase built-in | Resend for product mail, Supabase for auth mail |
| D6 | Data region | Default vs nearest users | Default for v1; revisit before beta |
| D7 | Billing | Stripe vs none | None until the agent runs end to end |
| D8 | Public profile page | Build vs skip | Skip in v1 |

## Accepted constraints

- English only at launch.
- One user per brand.
- No bulk actions.
- Manual handoff is a valid outcome, not a failure.
