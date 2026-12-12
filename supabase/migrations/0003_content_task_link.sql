-- A draft can come from a plan task. Keep the link so the plan shows what is
-- already written and the task closes when the draft is handled.

alter table public.content_items
  add column if not exists plan_task_id uuid references public.plan_tasks (id) on delete set null;

create index if not exists content_items_plan_task_idx on public.content_items (plan_task_id);
