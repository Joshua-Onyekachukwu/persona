# Database blueprint

Postgres on Supabase. Auth lives in `auth.users`. App data lives in `public`. Every user-owned row carries `brand_id`.

## Tenancy

```
auth.users 1 ── n brands 1 ── n (profile, strategy, plan, content, people, activity)
```

A brand is the isolation boundary. A user may own several brands. A brand belongs to one user in v1.

### Helpers

```sql
create or replace function public.owns_brand(target_brand uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.brands b
    where b.id = target_brand and b.owner_id = auth.uid()
  );
$$;
```

Every policy uses `owns_brand(brand_id)`. The service role bypasses RLS, so server code must filter by brand in its own queries too.

## Tables (v1)

### Identity and profile

| Table | Key columns |
| --- | --- |
| `profiles` | `id`, `user_id`, `display_name`, `headline`, `timezone`, `created_at` |
| `brands` | `id`, `owner_id`, `name`, `slug`, `kind`, `status`, `settings jsonb` |
| `professional_profiles` | `id`, `brand_id`, `summary`, `voice_notes`, `updated_at` |
| `profile_sources` | `id`, `brand_id`, `kind`, `url`, `raw_text`, `fetched_at` |
| `profile_claims` | `id`, `brand_id`, `source_id`, `claim`, `category`, `confidence`, `status` |
| `memory_items` | `id`, `brand_id`, `kind`, `content`, `embedding vector(1536) null`, `search tsvector`, `created_at` |

`profile_claims.status` is `proposed | accepted | rejected`. A claim without a source cannot be `accepted`.

### Strategy

| Table | Key columns |
| --- | --- |
| `user_goals` | `id`, `brand_id`, `title`, `metric`, `target_date`, `status` |
| `audience_segments` | `id`, `brand_id`, `name`, `description`, `keywords text[]` |
| `brand_strategies` | `id`, `brand_id`, `positioning`, `pillars jsonb`, `cadence jsonb`, `version` |
| `autonomy_policies` | `id`, `brand_id`, `action`, `level`, `limits jsonb` |

`autonomy_policies.level` is `ask | allow_listed | paused`. Default is `ask`.

### Planning

| Table | Key columns |
| --- | --- |
| `weekly_plans` | `id`, `brand_id`, `week_start`, `status`, `summary` |
| `plan_tasks` | `id`, `plan_id`, `brand_id`, `kind`, `title`, `brief`, `platform`, `due_at`, `status` |

`plan_tasks.status` is `proposed | approved | running | done | failed | skipped`.

### Accounts and capabilities

| Table | Key columns |
| --- | --- |
| `connected_accounts` | `id`, `brand_id`, `platform`, `handle`, `token_ciphertext`, `token_iv`, `token_tag`, `scopes text[]`, `status`, `expires_at` |
| `platform_capabilities` | `id`, `platform`, `action`, `availability`, `notes`, `checked_at` |

Tokens are AES-256-GCM ciphertext in the app layer. The encryption key is an env var, not a database row. `platform_capabilities` is global reference data, seeded by hand and refreshed when a platform changes its rules.

### Agent

| Table | Key columns |
| --- | --- |
| `agent_sessions` | `id`, `brand_id`, `kind`, `started_at`, `ended_at` |
| `agent_messages` | `id`, `session_id`, `brand_id`, `role`, `content`, `tokens` |
| `agent_tasks` | `id`, `brand_id`, `plan_task_id`, `kind`, `payload jsonb`, `status` |
| `task_runs` | `id`, `agent_task_id`, `brand_id`, `status`, `attempt`, `error`, `started_at`, `ended_at` |
| `agent_tool_runs` | `id`, `task_run_id`, `brand_id`, `tool`, `input jsonb`, `output jsonb`, `status`, `duration_ms` |
| `agent_activity` | `id`, `brand_id`, `kind`, `summary`, `ref_id`, `created_at` |

### Approval

| Table | Key columns |
| --- | --- |
| `approval_requests` | `id`, `brand_id`, `action`, `platform`, `payload jsonb`, `risk`, `status`, `expires_at` |
| `approval_decisions` | `id`, `request_id`, `brand_id`, `decision`, `edited_payload jsonb`, `decided_by`, `decided_at` |

`approval_requests.status` is `pending | approved | rejected | expired`. A decision row is immutable.

### Content and network

| Table | Key columns |
| --- | --- |
| `content_items` | `id`, `brand_id`, `platform`, `kind`, `body`, `status`, `version`, `parent_id`, `published_at`, `external_url` |
| `people` | `id`, `brand_id`, `name`, `handle`, `platform`, `profile_url`, `notes` |
| `relationships` | `id`, `brand_id`, `person_id`, `stage`, `last_touch_at`, `next_step` |
| `opportunities` | `id`, `brand_id`, `title`, `source_url`, `fit_score`, `status`, `notes` |
| `notifications` | `id`, `brand_id`, `kind`, `title`, `body`, `read_at` |

`content_items.status` is `draft | in_review | approved | published | handoff | archived`. `handoff` means the person must post it by hand.

### Operations

| Table | Key columns |
| --- | --- |
| `audit_logs` | `id`, `brand_id`, `actor`, `action`, `target`, `metadata jsonb`, `created_at` |

Every approval decision, token change and policy change writes an audit row.

## Conventions

- `id uuid primary key default gen_random_uuid()`.
- `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`.
- One trigger function `set_updated_at()` applied to every table that has `updated_at`.
- Text status columns use a check constraint, not a Postgres enum, so a new value does not need a type migration.
- Indexes: `brand_id` on every table; `(brand_id, status)` on queues; `due_at` on `plan_tasks`; GIN on `memory_items.search`.

## Migrations

Files live in `supabase/migrations`, named `0001_init.sql`, `0002_...`.

Order for `0001_init.sql`:

1. Extensions: `pgcrypto`, `pg_trgm`.
2. `brands`, then `owns_brand()`.
3. Tables in dependency order.
4. `set_updated_at()` and triggers.
5. Indexes.
6. RLS enable + policies per table.
7. Seed `platform_capabilities`.

Policy template:

```sql
alter table public.plan_tasks enable row level security;

create policy "owner reads plan tasks" on public.plan_tasks
  for select using (public.owns_brand(brand_id));

create policy "owner writes plan tasks" on public.plan_tasks
  for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id));
```

The `agent_tool_runs` and `audit_logs` tables are read-only for the owner: insert and update happen through the service role only.

## Not applied yet

The schema above is a blueprint. No migration has been applied to the Supabase project. Apply it as one reviewed file, then verify with a query per table.
