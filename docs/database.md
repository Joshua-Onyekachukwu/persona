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
| `0008_agent_runtime.sql` | strategy versions, settings, permissions, queue, metrics, reports, rate events, schedule and reconnect columns | Yes (2026-12-15) |
| `0009_oauth_tokens.sql` | `connected_accounts.refresh_ciphertext`, `refresh_iv`, `refresh_tag`, `external_id` | Yes (2026-12-25) |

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

## Tables — added in migration 0008

| Table or column | Purpose | Key columns |
| --- | --- | --- |
| `strategy_versions` | Earlier strategy versions | `brand_id`, `version`, `positioning`, `pillars`, `cadence`, `note`, `changed_by` |
| `brand_settings` | Mode, pause, quiet hours, mail opt-in, timezone | `brand_id`, `mode` (`review/supervised/autonomous`), `paused`, `timezone`, `quiet_hours`, `quiet_start`, `quiet_end`, `weekly_mail` |
| `action_permissions` | One row per brand and action | `brand_id`, `action`, `value` (`auto/ask/off`), `limits jsonb`, `changed_by` |
| `agent_queue` | Durable work | `brand_id`, `task_type`, `payload jsonb`, `status` (`queued/leased/done/failed/stopped_limit/paused`), `run_after`, `lease_until`, `locked_by`, `attempts`, `max_attempts`, `steps`, `tokens`, `last_error` |
| `post_metrics` | Platform numbers per post | `content_id`, `platform`, `views`, `likes`, `replies`, `reposts`, `followers`, `source` (`manual/api`), `captured_at` |
| `reports` | Daily, weekly, monthly | `brand_id`, `kind`, `period_start`, `body jsonb`, `sent_at`, unique `(brand_id, kind, period_start)` |
| `rate_events` | Burst limit counter | `brand_id`, `user_id`, `bucket`, `created_at` |
| `notifications.dedupe_key` | One notice per key | Unique `(brand_id, dedupe_key)` |
| `opportunities.reason`, `opportunities.pillar` | Why an opportunity fits | Source link is `source_url` |
| `content_items.scheduled_for`, `content_items.person_id` | Calendar and outreach recipient | Index `(brand_id, scheduled_for)` |
| `connected_accounts.paused`, `last_error`, `last_checked_at` | Pause and reconnect state | Token columns stay encrypted |
| `connected_accounts.refresh_ciphertext`, `refresh_iv`, `refresh_tag`, `external_id` | Encrypted refresh token and platform member id (X user id, LinkedIn sub) | Cleared with the access token on reconnect and disconnect |

RLS is on for every new table with `owner_all` using `owns_brand(brand_id)`. Existing brands were seeded with `brand_settings` and 11 `action_permissions` rows.

Note: `topic_watch` was never created; the pillar watch uses `research_results` with a one-day expiry.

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

## Migration order for 0008

1. `strategy_versions` — depends on `brands`.
2. `brand_settings`, `action_permissions` — no other dependency.
3. `agent_queue` — depends on `brands`.
4. `post_metrics`, `reports`, `rate_events`.
5. Column additions on `notifications`, `opportunities`, `content_items`, `connected_accounts`, plus indexes.
6. RLS `owner_all` on the new tables, then the seeds for existing brands.

After applying: `select count(*)` per table, then the RLS isolation test from `testing.md`.
