# Architecture

## Shape

A modular monolith on Next.js, deployed on Vercel, with Supabase for data and auth. One central agent. Durable work runs on Trigger.dev. No microservices in v1.

```
Browser (chat, views)
  │  server actions / route handlers
  ▼
Next.js app (Vercel)
  ├── auth and brand access (Supabase SSR)
  ├── views: home, chat, strategy, accounts, content, network,
  │          opportunities, approvals, activity, reports, settings
  ├── agent core: context builder, planner, tool loop, permission gate
  ├── modules: profile, memory, strategy, planning, content, people,
  │            approvals, activity, reports, notifications, policies
  └── integrations: X, LinkedIn, Tavily, OpenRouter
        │
        ├── Supabase Postgres (RLS, storage) + Auth
        └── Trigger.dev (schedules, queues, retries, long runs)
```

The chat is a view over the agent, not a separate product. Every view reads the same brand rows the agent writes.

## Modules

| Module | Owns | Public surface |
| --- | --- | --- |
| `auth` | Session, user, brand access | `getSession`, `requireUser` |
| `brands` | Brand, settings, mode, pause | `getBrand`, `setMode`, `pauseBrand` |
| `profile` | Profile, sources, claims | `getProfile`, `acceptClaim` |
| `memory` | Memory rows, search, context | `remember`, `searchMemory`, `buildBrandContext` |
| `strategy` | Goals, audiences, positioning, pillars, cadence | `getStrategy`, `saveStrategy` |
| `planning` | Weekly plans, tasks | `buildPlan`, `approveTask`, `rebuildPlan` |
| `content` | Drafts, versions, checks, publish state | `draft`, `checkDraft`, `markHandoff` |
| `people` | People, relationships, follow-ups | `findPeople`, `savePerson`, `touchPerson` |
| `approvals` | Requests, decisions | `request`, `decide` |
| `policies` | Autonomy mode, per-action permission, limits | `allowed`, `recordUse` |
| `activity` | Runs, tool calls, audit view | `logRun`, `listEvents` |
| `reports` | Daily, weekly, monthly reports | `buildReport`, `sendReport` |
| `agent` | Context, prompts, tool loop, chat | `runTask`, `chat` |
| `integrations` | Platform clients, token vault, search | per-platform client |

Rules:

- A module owns its tables. Another module calls its functions, not raw SQL.
- The agent calls tools. Tools call modules. The agent never writes SQL.
- UI components never import the service role client.
- The permission gate lives inside the tool runner, not in the prompt. A prompt cannot grant a permission.

## Agent runtime

One loop, one task at a time per brand and account:

1. **Load context.** Brand, mode, permissions, pause state, goal, strategy, memory, open approvals, account health, platform limits.
2. **Pick a task.** From the queue, the plan, or a chat instruction.
3. **Plan.** A short step list with tools and stop conditions. Written to `agent_tasks.plan`.
4. **Act.** One tool at a time, with a timeout and the permission gate before every public call.
5. **Record.** `agent_tool_runs`, `agent_activity`, memory writes, `audit_logs`.
6. **Report.** A summary line, plus a notification when a person is needed.

A run is durable. It is a row in `agent_tasks` with a status. If the worker dies, the task returns to the queue after its lease expires. The run does not depend on an open page.

## Data flow for a public action

```
plan task → draft → checks (length, facts, topics, duplicate)
   → permission gate → auto: publish now | ask: approval request
   → platform API → result → activity + metrics
   → if the API is closed: handoff with copy-ready text
```

An automatic action still writes a decision row, with `decided_by = 'policy'` and the rule that allowed it. A person can trace every public action to a rule.

## Chat and redirection

- One thread per brand, stored in `agent_messages`.
- A message is a task with `kind = 'chat'`.
- The agent answers with what it understood, what it changed, and what it will do next.
- A change to goals, topics or permissions is written as data, then shown as a diff before the next plan uses it.
- A chat message cannot grant a permission that settings does not allow.

## Background work

Trigger.dev tasks:

| Task | Schedule | Does |
| --- | --- | --- |
| `queue-drain` | every 5 minutes | Picks due tasks per brand, respects pause and quiet hours |
| `weekly-plan` | Monday 06:00 brand time | Builds the week from results and strategy |
| `daily-research` | daily 07:00 | Topics, conversations, people |
| `publish-due` | every 15 minutes | Publishes approved and automatic drafts that are due |
| `weekly-report` | Monday 07:00 | Builds and sends the review |
| `monthly-check` | first Monday | Strategy check |
| `token-refresh` | hourly | Refreshes tokens before expiry, marks dead ones |

Every task is idempotent and writes a `task_runs` row with status, attempt and error.

## Failure handling

- External calls: 20 second timeout, two retries with backoff, then stop.
- A platform 401 or 403 marks the account `needs_reconnect`, pauses that account and notifies.
- A failed publish checks the platform for the result before a retry, so a post is never sent twice.
- A failed run stays visible in activity with the error, minus secrets.
- A crashed worker releases its lease; the task returns to `queued` at most three times.

## Auth and permissions

- Supabase Auth with `@supabase/ssr`, cookies refreshed in middleware.
- Access tokens verified with the project JWKS.
- Every user table has `brand_id` and an RLS policy on `owns_brand(brand_id)`.
- The service role client lives in one server-only module, used by jobs and the agent.
- A connected account belongs to one brand. The tool runner refuses a token whose `brand_id` does not match the task.

## Environments

| Environment | App | Data | Jobs |
| --- | --- | --- | --- |
| Local | `next dev` | Supabase project | Inline runner; queue off |
| Preview | Vercel preview | Same project | Off |
| Production | Vercel | Supabase project | Trigger.dev production |

## Decisions still open

| # | Decision | Current lean |
| --- | --- | --- |
| 1 | Queue store | Postgres table first, Trigger.dev as the executor |
| 2 | Memory search | Full-text first, pgvector when recall fails |
| 3 | Rate limits | Postgres for v1, Upstash when jobs need it |
| 4 | Metrics source | Platform APIs only; no third-party analytics import |
| 5 | Public API | None in v1; server actions and one internal job API |
