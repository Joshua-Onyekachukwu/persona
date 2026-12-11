-- Persona initial schema.
-- Tenancy: every user-owned row carries brand_id. RLS uses owns_brand(brand_id).

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Profiles and brands
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  headline text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  slug text not null,
  kind text not null default 'personal' check (kind in ('personal', 'company', 'community')),
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create index if not exists brands_owner_idx on public.brands (owner_id);

create or replace function public.owns_brand(target_brand uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.brands b
    where b.id = target_brand
      and b.owner_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Profile data
-- ---------------------------------------------------------------------------

create table if not exists public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  summary text,
  voice_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id)
);

create table if not exists public.profile_sources (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null default 'url' check (kind in ('url', 'text', 'file', 'import')),
  url text,
  title text,
  raw_text text,
  fetched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_claims (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  source_id uuid references public.profile_sources (id) on delete set null,
  claim text not null,
  category text not null default 'other',
  confidence numeric(3, 2) not null default 0.5 check (confidence >= 0 and confidence <= 1),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accepted_claim_needs_source check (status <> 'accepted' or source_id is not null)
);

create table if not exists public.memory_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null default 'fact' check (kind in ('fact', 'preference', 'event', 'lesson')),
  content text not null,
  search tsvector generated always as (to_tsvector('english', content)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Strategy
-- ---------------------------------------------------------------------------

create table if not exists public.user_goals (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  title text not null,
  metric text,
  target_date date,
  status text not null default 'active' check (status in ('active', 'done', 'dropped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audience_segments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  name text not null,
  description text,
  keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_strategies (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  positioning text,
  pillars jsonb not null default '[]'::jsonb,
  cadence jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id)
);

create table if not exists public.autonomy_policies (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  action text not null,
  level text not null default 'ask' check (level in ('ask', 'allow_listed', 'paused')),
  limits jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, action)
);

-- ---------------------------------------------------------------------------
-- Planning
-- ---------------------------------------------------------------------------

create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  week_start date not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'running', 'done', 'archived')),
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, week_start)
);

create table if not exists public.plan_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.weekly_plans (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null default 'post' check (kind in ('post', 'reply', 'outreach', 'research', 'review')),
  title text not null,
  brief text,
  platform text,
  due_at timestamptz,
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'running', 'done', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Connected accounts and platform reference
-- ---------------------------------------------------------------------------

create table if not exists public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  platform text not null,
  handle text,
  token_ciphertext text,
  token_iv text,
  token_tag text,
  scopes text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'needs_reconnect', 'revoked')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, platform, handle)
);

create table if not exists public.platform_capabilities (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  action text not null,
  availability text not null check (availability in ('open', 'limited', 'closed', 'needs_approval')),
  notes text,
  checked_at timestamptz not null default now(),
  unique (platform, action)
);

-- ---------------------------------------------------------------------------
-- Agent
-- ---------------------------------------------------------------------------

create table if not exists public.agent_sessions (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null default 'manual',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.agent_sessions (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  role text not null check (role in ('system', 'user', 'assistant', 'tool')),
  content text not null,
  tokens integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  plan_task_id uuid references public.plan_tasks (id) on delete set null,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued', 'processing', 'complete', 'failed', 'stopped_limit')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.task_runs (
  id uuid primary key default gen_random_uuid(),
  agent_task_id uuid not null references public.agent_tasks (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  status text not null default 'running' check (status in ('running', 'complete', 'failed', 'stopped_limit')),
  attempt integer not null default 1,
  error text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_tool_runs (
  id uuid primary key default gen_random_uuid(),
  task_run_id uuid not null references public.task_runs (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  tool text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  status text not null default 'ok' check (status in ('ok', 'error')),
  duration_ms integer,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_activity (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null,
  summary text not null,
  ref_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Approvals
-- ---------------------------------------------------------------------------

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  action text not null,
  platform text,
  payload jsonb not null default '{}'::jsonb,
  risk text not null default 'low' check (risk in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.approval_decisions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.approval_requests (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected')),
  edited_payload jsonb,
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Content and network
-- ---------------------------------------------------------------------------

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  platform text,
  kind text not null default 'post' check (kind in ('post', 'reply', 'comment', 'article', 'message')),
  body text not null,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'published', 'handoff', 'archived')),
  version integer not null default 1,
  parent_id uuid references public.content_items (id) on delete set null,
  published_at timestamptz,
  external_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  name text not null,
  handle text,
  platform text,
  profile_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  stage text not null default 'found' check (stage in ('found', 'contacted', 'replied', 'warm', 'dormant')),
  last_touch_at timestamptz,
  next_step text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, person_id)
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  title text not null,
  source_url text,
  fit_score numeric(4, 2),
  status text not null default 'open' check (status in ('open', 'pursuing', 'won', 'lost', 'archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references public.brands (id) on delete cascade,
  actor text not null default 'user',
  action text not null,
  target text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'brands', 'professional_profiles', 'profile_sources', 'profile_claims',
    'memory_items', 'user_goals', 'audience_segments', 'brand_strategies', 'autonomy_policies',
    'weekly_plans', 'plan_tasks', 'connected_accounts', 'agent_sessions', 'agent_messages',
    'agent_tasks', 'task_runs', 'agent_activity', 'approval_requests', 'content_items',
    'people', 'relationships', 'opportunities', 'notifications'
  ]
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
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists professional_profiles_brand_idx on public.professional_profiles (brand_id);
create index if not exists profile_sources_brand_idx on public.profile_sources (brand_id);
create index if not exists profile_claims_brand_status_idx on public.profile_claims (brand_id, status);
create index if not exists memory_items_brand_idx on public.memory_items (brand_id);
create index if not exists memory_items_search_idx on public.memory_items using gin (search);
create index if not exists user_goals_brand_idx on public.user_goals (brand_id);
create index if not exists audience_segments_brand_idx on public.audience_segments (brand_id);
create index if not exists autonomy_policies_brand_idx on public.autonomy_policies (brand_id);
create index if not exists weekly_plans_brand_idx on public.weekly_plans (brand_id, week_start desc);
create index if not exists plan_tasks_brand_status_idx on public.plan_tasks (brand_id, status);
create index if not exists plan_tasks_due_idx on public.plan_tasks (due_at);
create index if not exists connected_accounts_brand_idx on public.connected_accounts (brand_id);
create index if not exists agent_tasks_brand_status_idx on public.agent_tasks (brand_id, status);
create index if not exists task_runs_task_idx on public.task_runs (agent_task_id);
create index if not exists agent_tool_runs_run_idx on public.agent_tool_runs (task_run_id);
create index if not exists agent_activity_brand_idx on public.agent_activity (brand_id, created_at desc);
create index if not exists approval_requests_brand_status_idx on public.approval_requests (brand_id, status);
create index if not exists content_items_brand_status_idx on public.content_items (brand_id, status);
create index if not exists people_brand_idx on public.people (brand_id);
create index if not exists opportunities_brand_idx on public.opportunities (brand_id);
create index if not exists notifications_brand_idx on public.notifications (brand_id, read_at);
create index if not exists audit_logs_brand_idx on public.audit_logs (brand_id, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.brands enable row level security;
drop policy if exists brands_owner on public.brands;
create policy brands_owner on public.brands
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

do $$
declare
  t text;
begin
  foreach t in array array[
    'professional_profiles', 'profile_sources', 'profile_claims', 'memory_items',
    'user_goals', 'audience_segments', 'brand_strategies', 'autonomy_policies', 'weekly_plans',
    'plan_tasks', 'connected_accounts', 'agent_sessions', 'agent_messages', 'agent_tasks',
    'task_runs', 'agent_activity', 'approval_requests', 'approval_decisions', 'content_items',
    'people', 'relationships', 'opportunities', 'notifications'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format(
      'create policy owner_all on public.%I for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id))',
      t
    );
  end loop;

  -- Read-only for the owner. Writes happen through the service role.
  foreach t in array array['agent_tool_runs', 'audit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_read on public.%I', t);
    execute format(
      'create policy owner_read on public.%I for select using (public.owns_brand(brand_id))',
      t
    );
  end loop;
end;
$$;

alter table public.platform_capabilities enable row level security;
drop policy if exists platform_capabilities_read on public.platform_capabilities;
create policy platform_capabilities_read on public.platform_capabilities
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- New user -> profile row
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Platform reference data
-- ---------------------------------------------------------------------------

insert into public.platform_capabilities (platform, action, availability, notes) values
  ('x', 'post', 'limited', 'Needs a developer app with write access. Free tier allows a small number of posts per month.'),
  ('x', 'search', 'limited', 'Search needs a paid API tier, about $200 per month.'),
  ('x', 'reply', 'needs_approval', 'Automated replies need prior written approval from X.'),
  ('x', 'like', 'closed', 'Automated likes are not supported.'),
  ('x', 'follow', 'closed', 'Bulk follow is not supported.'),
  ('x', 'dm', 'closed', 'Unsolicited automated DMs are not supported.'),
  ('linkedin', 'post', 'limited', 'Member posts need the w_member_social scope and the Share on LinkedIn product.'),
  ('linkedin', 'people_search', 'closed', 'Not available to third-party apps.'),
  ('linkedin', 'message', 'closed', 'Messaging API is not available to third-party apps.'),
  ('github', 'profile', 'open', 'Public profile and repositories are readable through an OAuth app.'),
  ('github', 'post', 'closed', 'GitHub has no social post action.')
on conflict (platform, action) do update
set availability = excluded.availability, notes = excluded.notes, checked_at = now();
