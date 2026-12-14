-- P8. A search result is cached for one day per brand and query, so the same
-- topic does not spend a second call. People found in a result keep a source
-- and a reason in the existing people table.

create table if not exists public.research_results (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  topic text not null,
  results jsonb not null default '[]'::jsonb,
  provider text not null default 'tavily',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (brand_id, topic)
);

create index if not exists research_results_brand_expiry_idx
  on public.research_results (brand_id, expires_at desc);

alter table public.research_results enable row level security;
drop policy if exists owner_all on public.research_results;
create policy owner_all on public.research_results
  for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id));

alter table public.people
  add column if not exists source_url text;
alter table public.people
  add column if not exists reason text;
alter table public.people
  add column if not exists topic text;

create index if not exists people_brand_topic_idx on public.people (brand_id, topic);
