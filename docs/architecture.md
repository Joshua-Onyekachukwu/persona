# Architecture

## Shape

A modular monolith on Next.js, deployed on Vercel, with Supabase for data and auth. One central agent. Background work runs on Trigger.dev. No microservices in v1.

```
Browser
  │  server actions / route handlers
  ▼
Next.js app (Vercel)
  ├── auth (Supabase SSR)
  ├── modules (profile, brand, strategy, plan, content, people, approval, activity)
  ├── agent core (context builder, planner, tool runner)
  └── integrations (X, LinkedIn, GitHub, Tavily, OpenRouter)
        │
        ├── Supabase Postgres (RLS, storage)
        └── Trigger.dev (scheduled and long jobs)
```

## Modules

| Module | Owns | Public surface |
| --- | --- | --- |
| `auth` | Session, user record, brand access | `getSession`, `requireUser` |
| `brands` | Brand container, settings, policies | `listBrands`, `createBrand` |
| `profile` | Professional profile, claims, sources | `getProfile`, `addClaim` |
| `memory` | Memory items, search | `remember`, `search` |
| `strategy` | Goals, audiences, brand strategy | `getStrategy`, `saveStrategy` |
| `planning` | Weekly plans, tasks | `createPlan`, `approveTask` |
| `content` | Drafts, versions, handoff | `draft`, `markPublished` |
| `people` | People, relationships, notes | `findPeople`, `savePerson` |
| `approvals` | Requests, decisions | `requestApproval`, `decide` |
| `activity` | Runs, tool calls, reports | `logRun`, `weeklyReport` |
| `agent` | Context, prompts, planner, tool loop | `runAgentTask` |
| `integrations` | Platform clients, token vault | per-platform client |

Rules:

- A module owns its tables. Another module reads through its public functions, not raw SQL.
- The agent calls tools. Tools call modules. The agent never writes SQL.
- UI components do not import the service role client.

## Agent design

One agent with a fixed loop:

1. **Load context.** Brand, profile claims, goals, recent activity, open approvals, platform limits.
2. **Choose a task.** From the plan, or a request from the person.
3. **Plan.** Small step list with the tools it will use.
4. **Act.** Tool calls with validation, retries and a budget.
5. **Record.** Write `agent_tool_runs`, `agent_messages` and memory changes.
6. **Gate.** Any public action becomes an `approval_request` unless a policy allows it.

Limits: max steps per run, max tokens per run, max tool calls per run, wall-clock limit. A run that hits a limit stops and reports.

## Data flow for a public action

```
plan task → agent drafts → policy check → approval request
   → person decides → publish tool (platform API) → activity log
```

If the platform has no publish API for the action, the final step becomes "copy to clipboard / open composer" and the record says `manual_handoff`.

## Auth and permissions

- Supabase Auth with `@supabase/ssr`. Cookies refreshed in middleware.
- Access tokens verified with the project JWKS. No extra network call per request.
- Every user-owned table has `brand_id` and an RLS policy that calls `owns_brand(brand_id)`.
- The service role client lives in one server-only module and is used only for jobs and admin tasks.

## Background work

Trigger.dev tasks:

- `weekly-plan` — Sunday, per active brand.
- `run-queue` — every 15 minutes, picks approved tasks that are due.
- `daily-research` — finds people and threads for the week.
- `weekly-report` — builds the activity summary.

Tasks are idempotent. Each one writes a `task_runs` row with a status and an error field.

## Failure handling

- External calls use timeouts and bounded retries with backoff.
- A failed tool run marks the task `failed` and creates a notification. It does not retry forever.
- Integration errors are stored with the platform response, minus secrets.

## Environments

| Environment | App | Data | Jobs |
| --- | --- | --- | --- |
| Local | `next dev` | Supabase project (dev schema) | Inline runner, no Trigger.dev |
| Preview | Vercel preview | Same project, preview-safe | Disabled |
| Production | Vercel production | Supabase project | Trigger.dev production |

## Decisions still open

- Embeddings for memory search: pgvector later, Postgres full-text first.
- One app at the repo root with a single route tree (current choice).
- Rate-limit store for public endpoints (Upstash or Postgres).
