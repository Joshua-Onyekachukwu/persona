# Database blueprint

Postgres on Supabase. Auth lives in `auth.users`. App data lives in `public`. Every user row carries `brand_id`.

## State

| Migration | Contents | Applied |
| --- | --- | --- |
| `0001_init.sql` | 28 tables, `owns_brand()`, RLS, capability seed | Yes |
| `0002_plan_reason.sql` | `plan_tasks.reason` | Yes |
| `0003_content_task_link.sql` | `content_items.plan_task_id` | Yes |
| `0004_memory_and_drafts.sql` | memory kind, source, confidence, topics, status; draft refs and checks | Yes |
| `0005_research.sql` | `research_results` cache; people source, reason, topic | Yes |
| `0006_draft_source_rows.sql` | `draft_source` allows `rows` | Yes |
| `0007_agent_changes.sql` | chat instruction and diff | Yes |
| `0008_agent_runtime.sql` | queue, permissions, reports, metrics (planned) | Planned |

## Tenancy

```
auth.users 1 ── n brands 1 ── n (profile, memory, strategy, plan, content, people, activity, reports)
```

A brand is the isolation boundary. One owner per brand in v1. A token belongs to one brand and no other.

### Helper

```sql
create or replace function public.owns_brand(target_brand uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.brands b where b.id = target_brand and b.owner_id = auth.uid());
$$;
```

Every policy uses `owns_brand(brand_id)`. The service role bypasses RLS, so server code must still filter by brand.

## Tables — applied

| Group | Table | Notes |
| --- | --- | --- |
| Profile | `profiles`, `professional_profiles`, `profile_sources`, `profile_claims` | Claim status `proposed / accepted / rejected` |
| Memory | `memory_items` | `search tsvector`, embedding column reserved |
| Strategy | `brand_strategies`, `user_goals`, `audience_segments` | Versioned strategy |
| Permissions | `autonomy_policies` | `action`, `level`, `limits jsonb` |
| Planning | `weekly_plans`, `plan_tasks` | Task status `proposed / approved / running / done / failed / skipped` |
| Accounts | `connected_accounts`, `platform_capabilities` | AES-256-GCM token columns |
| Content | `content_items`, `content_versions` | Status `draft / in_review / approved / published / handoff / archived` |
| Approval | `approval_requests`, `approval_decisions` | Decision rows are immutable |
| Network | `people`, `relationships`, `opportunities` | Stage, last touch, next step |
| Agent | `agent_sessions`, `agent_messages`, `agent_tasks`, `task_runs`, `agent_tool_runs`, `agent_activity` | Chat and run history |
| Ops | `notifications`, `audit_logs` | Owner reads audit; service role writes |

## Tables — added on 2026-12-13

| Table or column | Purpose |
| --- | --- |
| `memory_items.kind, source_id, confidence, topics, status, superseded_by` | Retrieval and the boundary check |
| `content_items.draft_source, context_refs, draft_checks` | The rows a draft used and the result of each check |
| `research_results` | Cached search output per brand and topic for one day |
| `people.source_url, reason, topic` | Why a person is on the shortlist and where they were found |
| `agent_changes` | A chat instruction and the exact diff it made |

## Tables — planned for the agent runtime (migration 0008)

| Table | Purpose | Key columns |
| --- | --- | --- |
| `brand_settings` | Mode, quiet hours, mail opt-in, timezone | `brand_id`, `mode`, `quiet_hours jsonb`, `weekly_mail boolean` |
| `action_permissions` | One row per brand and action | `brand_id`, `action`, `value`, `limits jsonb`, `changed_by` |
| `agent_queue` | Durable work | `brand_id`, `task_type`, `payload jsonb`, `status`, `run_after`, `lease_until`, `attempts` |
| `post_metrics` | Platform numbers per post | `content_id`, `views`, `likes`, `replies`, `captured_at` |
| `reports` | Daily, weekly, monthly | `brand_id`, `kind`, `period_start`, `body jsonb`, `sent_at` |
| `agent_changes` | A chat instruction and its effect | `brand_id`, `instruction`, `diff jsonb`, `applied_at` |
| `topic_watch` | Topics and people to monitor | `brand_id`, `query`, `kind`, `last_run_at` |

`action_permissions.value` is `auto`, `ask` or `off`. `agent_queue.status` is `queued`, `leased`, `done`, `failed`, `stopped_limit`, `paused`.

## Conventions

- `id uuid primary key default gen_random_uuid()`.
- `created_at`, `updated_at` with one `set_updated_at()` trigger.
- Check constraints on status text, not Postgres enums.
- Indexes: `brand_id` everywhere; `(brand_id, status)` on queues; `(brand_id, run_after)` on `agent_queue`; GIN on `memory_items.search`; `due_at` on `plan_tasks`.
- A decision, permission change or publish writes `audit_logs` in the same transaction where possible.

## Policy template

```sql
alter table public.action_permissions enable row level security;

create policy "owner reads permissions" on public.action_permissions
  for select using (public.owns_brand(brand_id));

create policy "owner writes permissions" on public.action_permissions
  for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id));
```

`agent_tool_runs`, `task_runs` and `audit_logs` are read-only for the owner. Insert and update happen through the service role.

## Migration order for 0004

1. `brand_settings`, `action_permissions` — no dependencies.
2. `agent_queue`, `topic_watch`, `research_results`.
3. `post_metrics`, `reports`, `agent_changes`.
4. Indexes and policies.
5. Seed `action_permissions` for existing brands from `autonomy_policies`.

After applying: `select count(*)` per table, then the RLS isolation test from `testing.md`.
