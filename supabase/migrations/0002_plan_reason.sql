-- Add a reason to each planned task.
-- The reason states why the task belongs in the week, for example the goal it
-- serves or the audience it speaks to. Nullable so old rows keep working.

alter table public.plan_tasks
  add column if not exists reason text;
