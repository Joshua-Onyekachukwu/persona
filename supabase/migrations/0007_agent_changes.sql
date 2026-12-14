-- P12. A chat instruction and the exact change it made. The diff is shown in
-- the thread, and the next plan reads the changed rows.

create table if not exists public.agent_changes (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  instruction text not null,
  diff jsonb not null default '[]'::jsonb,
  applied_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists agent_changes_brand_idx on public.agent_changes (brand_id, applied_at desc);

alter table public.agent_changes enable row level security;
drop policy if exists owner_all on public.agent_changes;
create policy owner_all on public.agent_changes
  for all using (public.owns_brand(brand_id)) with check (public.owns_brand(brand_id));
