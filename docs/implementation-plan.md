# Implementation plan

What is built, what comes next, and how each step is checked. Read this with `roadmap.md` for the order and `access-checklist.md` for the keys.

## Built and verified

| Area | Where | Proof |
| --- | --- | --- |
| Marketing site | `src/app/(marketing)/page.tsx` and `src/components/home/*` | Live on Vercel, sections render in light and dark |
| Auth | `src/app/(auth)/*`, `src/lib/supabase/*` | Signup, login, logout tested in the browser |
| Brands | `dashboard`, `dashboard/brands` | Two brands, isolated by RLS |
| Profile | `dashboard/brands/[id]/profile` | Summary, sources, claims, claim accept all saved |
| Strategy | `dashboard/brands/[id]/strategy` | Positioning, pillars, cadence, goals, audiences, policy saved |
| Data | `supabase/migrations/0001_init.sql` | 28 tables applied to the live project |
| Design | tokens, buttons, badges, cards, scroll reveal | Sections share one motion system |
| Planning | `lib/agent/plan.ts`, `dashboard/brands/[id]/plan` | Plan built from saved rows, task approve and skip saved |
| Content | `dashboard/brands/[id]/content` | Draft, version, approval request, decision, copy, handoff |

## Built in the last step

### P6 Planning — done

`lib/agent/plan.ts` builds the week from the goal, pillars, cadence, audiences and accepted claims. `buildPlanWithModel` upgrades the briefs when `OPENROUTER_API_KEY` is set, and falls back to the rule plan on any error. The plan page shows the week, the reason for each task, and approve or skip. A rebuild replaces the week. Each run writes a line to `agent_activity`.

Check: the plan page produced 3 tasks from the test brand's saved rows, and an approval moved the task to `approved`.

### P7 Content — done for handoff

A task opens a composer with its brief. The draft saves with a version, then moves `draft` → `in_review` → `approved` or back to `draft`. An approval writes `approval_requests` and `approval_decisions`, closes the plan task to `done`, and logs the action. The approved draft offers a copy button, the platform composer link and a handoff mark. `content_items.plan_task_id` keeps the link to the task.

Check: one draft went from `draft` to `handoff`, with an audit row for each step.

## Coming next

### P8 Platforms, then P9 Jobs

Goal: a brand gets a weekly plan of 3 to 7 tasks, each with a reason.

- Data: `plans`, `plan_tasks` (both exist in the schema).
- Server: `src/lib/agent/plan.ts` with one function `generateWeeklyPlan(brandId)`.
  Inputs: profile summary, accepted claims, goals, audience, cadence, publish policy.
  Output: JSON with tasks: `day`, `kind` (post, reply, research, follow-up), `platform`, `reason`, `draft_brief`.
- Model call through OpenRouter with a fixed JSON schema. Timeout 45s, one retry.
- UI: `dashboard/brands/[id]/plan` shows the week, each task with approve, edit and skip.
- Job: one run each Monday through Trigger.dev. Until the key exists, a "Generate this week" button runs the same function inline.
- Check: a plan appears for a brand, every task has a reason, and a skipped task is missing from the next plan.

### P7 Content

Goal: a task becomes a draft, a draft becomes an approval record, and an approval becomes a post or a handoff.

- Data: `content_items`, `content_versions`, `approval_requests`, `action_log`.
- Server: `src/lib/agent/draft.ts`. The prompt gets the task brief, the profile voice notes and the platform limit.
- Approval gate: a draft cannot leave `pending` without a row in `approval_requests` with a decision and a time.
- Handoff: a copy button, the platform composer link, and `manual_handoff` written to `action_log`.
- UI: approval inbox with the draft, the target, the rule that matched and the reason from the plan.
- Check: one draft approved and published or handed off, one rejected, both visible in the activity page.

Goal: a real post goes to X and LinkedIn through their APIs. This is the only missing part of P7.

- X: OAuth 2.0 with PKCE, scopes `tweet.read`, `tweet.write`, `users.read`, `offline.access`. Post through `POST /2/tweets`.
- LinkedIn: OAuth 2.0, scope `w_member_social`, Share on LinkedIn product. Post through `POST /rest/posts` as the member.
- Tokens: AES-256-GCM with `CREDENTIAL_ENCRYPTION_KEY`, one row per brand and platform. Refresh on a 401, then mark `needs_reconnect`.
- Rules: no automated follow, like, direct message or connection request. Reply only to a mention the person picks.
- Check: one real post on a test account per platform, and a failed refresh shows the reconnect prompt.

### P9 Background runs

Goal: the plan runs on schedule and reports what happened.

- Trigger.dev job `weekly-plan`, one schedule per brand timezone.
- Each run: load context, generate the plan, write `agent_activity`, send one mail through Resend.
- Budgets from `agent-behaviour.md`: 8 steps, 12 tool calls, 40k tokens, 3 minutes.
- Check: a scheduled run in production writes a plan and one email arrives.

### P10 Hardening

Goal: the product can be watched and trusted.

- Sentry: server and client, one DSN, release tag from the commit.
- PostHog: signup, brand create, plan approve, draft approve, handoff copy.
- Rate limits: per user and per brand on model calls, stored in Postgres.
- Audit review page: every public action with its decision, time and result.
- Check: a thrown error reaches Sentry, and each of the five events appears in PostHog.

## Before the public launch

1. Custom domain, then set it in Supabase Auth redirect URLs and `NEXT_PUBLIC_APP_URL`.
2. Delete test users, the `test` strategy row and the duplicate brand.
3. Password reset mail template with the verified sender domain.
4. Legal pages: terms, privacy, data deletion.
5. Uptime check on the production URL.

## Rules that do not change

- No public action without a recorded decision.
- No invented claim; a claim without a source is a question.
- No browser bot to work around a platform limit.
- One brand, one identity. Data never crosses a brand.
- A missing key turns a feature off. It never turns on a fake.
