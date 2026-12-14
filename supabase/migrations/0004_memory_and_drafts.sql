-- P7. Memory rows get the fields retrieval needs, and a draft keeps the rows
-- it used plus the result of each check. Old rows keep their values.

alter table public.memory_items drop constraint if exists memory_items_kind_check;
alter table public.memory_items
  add constraint memory_items_kind_check
  check (kind in ('fact', 'preference', 'boundary', 'opinion', 'lesson', 'interaction', 'event'));

alter table public.memory_items
  add column if not exists source_id uuid references public.profile_sources (id) on delete set null;
alter table public.memory_items
  add column if not exists confidence text not null default 'stated'
  check (confidence in ('stated', 'inferred', 'measured'));
alter table public.memory_items
  add column if not exists topics text[] not null default '{}';
alter table public.memory_items
  add column if not exists status text not null default 'active'
  check (status in ('active', 'superseded', 'removed'));
alter table public.memory_items
  add column if not exists superseded_by uuid references public.memory_items (id) on delete set null;

create index if not exists memory_items_brand_status_idx on public.memory_items (brand_id, status);
create index if not exists memory_items_topics_idx on public.memory_items using gin (topics);

-- A draft records where its text came from, so the person can see the citation.
alter table public.content_items
  add column if not exists draft_source text check (draft_source in ('model', 'person'));
alter table public.content_items
  add column if not exists context_refs jsonb not null default '[]'::jsonb;
alter table public.content_items
  add column if not exists draft_checks jsonb not null default '[]'::jsonb;

create index if not exists content_items_body_search_idx on public.content_items using gin (
  to_tsvector('english', body)
);
