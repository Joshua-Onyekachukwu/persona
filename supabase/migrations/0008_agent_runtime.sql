-- P8/P9/P10/P11/P13/P14 runtime:
-- strategy versions, settings, permissions, durable queue, post metrics,
-- reports, notifications dedupe, opportunities reason, content schedule,
-- account reconnect fields and rate limit events.

-- ---------------------------------------------------------------------------
-- Strategy versions (2.4)
-- ---------------------------------------------------------------------------

create table if not exists public.strategy_versions (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  version integer not null,
  positioning text,
  pillars jsonb not null default '[]'::jsonb,
  cadence jsonb not null default '{}'::jsonb,
  note text,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (brand_id, version)
);

create index if not exists strategy_versions_brand_idx on public.strategy_versions (brand_id, version desc);

-- ---------------------------------------------------------------------------
-- Brand settings and permissions (6.1, 6.2, 6.4, 9.4)
-- ---------------------------------------------------------------------------

create table if not exists public.brand_settings (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  mode text not null default 'supervised' check (mode in ('review', 'supervised', 'autonomous')),
  paused boolean not null default false,
  timezone text not null default 'UTC',
  quiet_hours boolean not null default true,
  quiet_start smallint not null default 22 check (quiet_start between 0 and 23),
  quiet_end smallint not null default 7 check (quiet_end between 0 and 23),
  weekly_mail boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id)
);

create table if not exists public.action_permissions (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  action text not null,
  value text not null default 'ask' check (value in ('auto', 'ask', 'off')),
  limits jsonb not null default '{}'::jsonb,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, action)
);

-- ---------------------------------------------------------------------------
-- Durable queue (7.2, 7.4)
-- ---------------------------------------------------------------------------

create table if not exists public.agent_queue (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  task_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued'
    check (status in ('queued', 'leased', 'done', 'failed', 'stopped_limit', 'paused')),
  run_after timestamptz not null default now(),
  lease_until timestamptz,
  locked_by text,
  attempts integer not null default 0,
  max_attempts integer not null default 2,
  steps integer not null default 0,
  tokens integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agent_queue_ready_idx on public.agent_queue (status, run_after);
create index if not exists agent_queue_brand_idx on public.agent_queue (brand_id, status);

-- ---------------------------------------------------------------------------
-- Post metrics (5.6) and reports (2.5, 7.6)
-- ---------------------------------------------------------------------------

create table if not exists public.post_metrics (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  content_id uuid not null references public.content_items (id) on delete cascade,
  platform text,
  views integer not null default 0 check (views >= 0),
  likes integer not null default 0 check (likes >= 0),
  replies integer not null default 0 check (replies >= 0),
  reposts integer not null default 0 check (reposts >= 0),
  followers integer,
  source text not null default 'manual' check (source in ('manual', 'api')),
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists post_metrics_content_idx on public.post_metrics (content_id, captured_at desc);
create index if not exists post_metrics_brand_idx on public.post_metrics (brand_id, captured_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null check (kind in ('daily', 'weekly', 'monthly')),
  period_start date not null,
  body jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, kind, period_start)
);

create index if not exists reports_brand_kind_idx on public.reports (brand_id, kind, period_start desc);

-- ---------------------------------------------------------------------------
-- Rate limit events (8.4)
-- ---------------------------------------------------------------------------

create table if not exists public.rate_events (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  user_id uuid,
  bucket text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_events_bucket_idx on public.rate_events (brand_id, bucket, created_at desc);

-- ---------------------------------------------------------------------------
-- Column additions
-- ---------------------------------------------------------------------------

alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_dedupe_idx
  on public.notifications (brand_id, dedupe_key);

alter table public.opportunities add column if not exists reason text;
alter table public.opportunities add column if not exists pillar text;

alter table public.content_items
  add column if not exists scheduled_for timestamptz;
alter table public.content_items
  add column if not exists person_id uuid references public.people (id) on delete set null;
create index if not exists content_items_scheduled_idx on public.content_items (brand_id, scheduled_for);

alter table public.connected_accounts add column if not exists paused boolean not null default false;
alter table public.connected_accounts add column if not exists last_error text;
alter table public.connected_accounts add column if not exists last_checked_at timestamptz;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['brand_settings', 'action_permissions', 'agent_queue', 'reports']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS for new tables
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'strategy_versions', 'brand_settings', 'action_permissions', 'agent_queue',
    'post_metrics', 'reports', 'rate_events'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format(
      'create policy owner_all on public.%I for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id))',
      t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Seed settings and default permissions for existing brands
-- ---------------------------------------------------------------------------

insert into public.brand_settings (brand_id)
select id from public.brands
on conflict (brand_id) do nothing;

insert into public.action_permissions (brand_id, action, value)
select b.id, a.action, a.value
from public.brands b
cross join (values
  ('research', 'auto'),
  ('discover_people', 'auto'),
  ('draft_content', 'auto'),
  ('schedule_content', 'auto'),
  ('publish_post', 'ask'),
  ('publish_thread', 'ask'),
  ('comment', 'ask'),
  ('follow', 'ask'),
  ('send_message', 'off'),
  ('accept_invite', 'ask'),
  ('delete_content', 'ask')
) as a(action, value)
on conflict (brand_id, action) do nothing;
