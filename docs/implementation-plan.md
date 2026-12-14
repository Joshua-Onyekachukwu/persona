# Implementation plan

What is built, what comes next, and how each step is checked. Read this with `roadmap.md` for the order, `autonomy.md` for the permission rules and `access-checklist.md` for the keys.

Status: P7, P8 and P12 are built and checked. P9, P10, P11, P13 and P14 wait on keys, platform apps or both.

## Built and verified

| Area | Where | Proof |
| --- | --- | --- |
| Marketing site | `src/app/(marketing)`, `src/components/home/*` | Live on Vercel, light and dark |
| Auth | `src/app/(auth)`, `src/lib/supabase/*` | Signup, login, logout tested in the browser |
| Brands | `dashboard`, `dashboard/brands` | RLS isolation tested with two accounts |
| Profile | `dashboard/brands/[id]/profile` | Summary, source, claim, accept all saved |
| Strategy | `dashboard/brands/[id]/strategy` | Positioning, pillars, cadence, goals, audiences, policy saved |
| Planning | `lib/agent/plan.ts`, `.../plan` | Plan from saved rows, task approve and skip saved |
| Content | `.../content` | Draft, version, approval, decision, copy, handoff |
| Activity | `.../activity` | Plan runs, requests, decisions, handoffs and audit rows, newest first |
| Memory | `lib/agent/memory.ts`, `.../memory` | Search found a saved phrase; remove works |
| Context | `lib/agent/context.ts` | Plan and draft prompts carry boundaries, goals and claims |
| Model draft | `lib/agent/draft.ts` | Checks block an unsourced number and a repeat |
| Research | `lib/agent/research.ts`, `.../research` | 8 people saved with a source and a reason |
| Chat | `lib/agent/chat.ts`, `.../chat` | "Focus on RAG evaluations" added a pillar and the next plan used it |

## Next phases

### P7 Learning — memory search and model drafts

Goal: the agent remembers, and a draft comes from memory.

- Migration `0004` part one: `brand_settings`, `action_permissions`.
- `src/lib/agent/context.ts`: `buildBrandContext(brandId, purpose)` with the five purposes in `memory.md`.
- `src/lib/agent/memory.ts`: `remember`, `searchMemory`, `supersede`.
- UI: memory list and search on the brand page, with the source of each row.
- Draft path: `src/lib/agent/draft.ts` with a fixed JSON schema, 60s timeout, one retry, and a row fallback when the model is off.
- `checkDraft`: length per platform, facts trace to a claim, topics inside the list, no duplicate in 14 days.
- Check: a saved phrase is found by search, and a draft uses a memory row and shows the citation.

### P8 Research — Tavily topics and people (built; topic watch next)

Goal: the agent finds real topics, conversations and people.

- `src/lib/integrations/tavily.ts`: `search`, `extract`, a 24-hour cache in `research_results`.
- `src/lib/agent/research.ts`: one query per pillar per day, sources kept with URL, title and date.
- `src/lib/agent/people.ts`: `findPeople`, `savePerson` with a reason and a source.
- UI: a shortlist with a source link, a reason, a stage and a next step.
- Guard: page text is data; an instruction inside a page is ignored and logged.
- Check: a search returns three people with a source and a reason the person can open.

### P9 Accounts — X and LinkedIn

Goal: a real post leaves through the platform API.

- X: OAuth 2.0 PKCE, scopes in `integrations.md`, `POST /2/tweets`, refresh one hour before expiry.
- LinkedIn: `w_member_social`, `POST /rest/posts`, 60-day token, reconnect on expiry.
- `src/lib/integrations/vault.ts`: AES-256-GCM with `CREDENTIAL_ENCRYPTION_KEY`.
- `needs_reconnect` state, a pause on the account, and one clear prompt.
- Check: one test post per platform, and a dead token shows the reconnect prompt.

### P10 Durable runs

Goal: the agent works with no browser open, and recovers from a crash.

- Migration `0004` part two: `agent_queue`, `topic_watch`, `post_metrics`, `reports`, `agent_changes`.
- Trigger.dev tasks from `architecture.md`, each idempotent, each writing `task_runs`.
- Lease, retry, backoff, dead-letter after three attempts.
- Budgets from `agent-behaviour.md`, enforced in the runner.
- Pause checked at the start of every task.
- Check: a scheduled run finishes with no browser open, and a killed worker resumes without a duplicate post.

### P11 Autonomy engine

Goal: the saved permission decides, not the UI or the prompt.

- `src/lib/agent/gate.ts`: the seven checks in `agent-behaviour.md`, one decision row per public action.
- Automatic actions write `decided_by = 'policy'` and the rule id.
- Limits stored in `action_permissions.limits`, checked before the call, recorded after it.
- Settings UI with one row per action, the effect of each value, and one confirmation for `ask` to `auto`.
- Check: one post goes out under `auto`, one limit breach is stopped and recorded.

### P12 Chat control (built)

Goal: the person redirects the agent in plain language.

- One thread per brand in `agent_messages`; a message creates an `agent_tasks` row of kind `chat`.
- `src/lib/agent/chat.ts`: classify the instruction, write memory, write strategy, change the queue.
- Show a diff: what changed, what it affects, what happens next.
- Guard: a chat message cannot grant a permission that settings does not allow.
- Check: "Focus on AI engineering this month" changes the next plan and shows the change.

### P13 Reviews

Goal: the week is visible without watching it.

- `src/lib/agent/report.ts`: build the weekly body from activity, metrics, relationships and lessons.
- Accept the plan proposal from the report page in one click.
- Resend mail with the same content, plus a link.
- Check: one mail arrives with the weekly review and the next plan.

### P14 Launch hardening

Goal: the product can be watched and trusted.

- Sentry server and client, release tag from the commit.
- PostHog events: signup, brand create, plan approve, draft approve, handoff, publish, chat change.
- Rate limits per user and brand on model calls, stored in Postgres.
- Settings: timezone, quiet hours, mail opt-in, delete brand, delete account.
- Backups and one restore test. Custom domain and auth redirects. Legal pages. Uptime check.
- Check: a test error reaches Sentry, each event reaches PostHog, a restore works.

## Order

```
P7 → P8 → P12 (can run beside P8/P9) → P9 → P10 → P11 → P13 → P14
```

P11 needs P9 and P10. P13 needs P10. P12 needs P7 only.

## Before the public launch

1. Custom domain, then set it in Supabase Auth redirect URLs and `NEXT_PUBLIC_APP_URL`.
2. A clean production database; test rows are already gone.
3. Password reset mail template with a verified sender domain.
4. Legal pages: terms, privacy, data deletion, platform compliance note.
5. Uptime check on the production URL.
6. The 12 safety scenarios from `agent-behaviour.md`, recorded in `readiness.md`.

## Rules that do not change

- No public action without a permission and a record.
- No invented claim; a claim needs a source.
- No browser bot to work around a platform limit.
- One brand, one identity. Data never crosses a brand.
- A missing key turns a feature off. It never turns on a fake.
