import { setTaskStatus } from '@/app/(app)/dashboard/brands/[id]/plan/actions';
import { GeneratePlanForm } from '@/components/dashboard/plan-forms';
import { currentWeekStart, weekLabel } from '@/lib/agent/plan';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Weekly plan — Persona'),
};

type Plan = { id: string; week_start: string; status: string; summary: string | null };
type PlanTask = {
  id: string;
  kind: string;
  title: string;
  brief: string | null;
  reason: string | null;
  platform: string | null;
  due_at: string | null;
  status: string;
};

const statusTone: Record<string, string> = {
  proposed: 'badge badge-yellow',
  approved: 'badge badge-green',
  skipped: 'badge badge-gray-light',
  done: 'badge badge-green',
  failed: 'badge badge-gray-light',
};

const kindLabel: Record<string, string> = {
  post: 'Post',
  reply: 'Reply',
  outreach: 'Outreach',
  research: 'Research',
  review: 'Review',
};

function dayLabel(value: string | null) {
  if (!value) {
    return 'No date';
  }
  return new Date(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const weekStart = currentWeekStart();

  const { data: planData } = await supabase
    .from('weekly_plans')
    .select('id, week_start, status, summary')
    .eq('brand_id', brand.id)
    .eq('week_start', weekStart)
    .maybeSingle();

  const plan = (planData ?? null) as Plan | null;
  const { data: taskData } = plan
    ? await supabase.from('plan_tasks').select('*').eq('plan_id', plan.id).order('due_at', { ascending: true })
    : { data: [] as PlanTask[] };
  const tasks = (taskData ?? []) as PlanTask[];

  const { data: draftData } = await supabase
    .from('content_items')
    .select('id, plan_task_id, status')
    .eq('brand_id', brand.id)
    .not('plan_task_id', 'is', null);
  const draftByTask = new Map(
    ((draftData ?? []) as { id: string; plan_task_id: string; status: string }[]).map((row) => [row.plan_task_id, row]),
  );

  const { data: strategy } = await supabase
    .from('brand_strategies')
    .select('positioning, pillars, cadence')
    .eq('brand_id', brand.id)
    .maybeSingle();
  const { data: goals } = await supabase
    .from('user_goals')
    .select('id, title')
    .eq('brand_id', brand.id)
    .eq('status', 'active')
    .limit(1);

  const hasStrategy = Boolean(strategy?.positioning || (strategy?.pillars as string[] | undefined)?.length);
  const hasGoal = (goals ?? []).length > 0;
  const ready = hasStrategy || hasGoal;

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-heading-3">Weekly plan</h1>
            <p className="mt-2 max-w-[680px]">
              The week of {weekLabel(weekStart)}. Each task names the goal it serves. Nothing is published until you
              approve it.
            </p>
          </div>
          {plan ? <span className={plan.status === 'approved' ? 'badge badge-green' : 'badge badge-yellow'}>{plan.status}</span> : null}
        </div>
      </div>

      {!ready ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6">Set a goal or a positioning line first</h2>
          <p className="mt-2 max-w-[640px]">
            The planner reads your saved strategy. Without a goal or a positioning line it has nothing to plan around.
          </p>
          <Link href={`/dashboard/brands/${brand.id}/strategy`} className="text-tagline-2 text-primary-500 mt-4 inline-block">
            Open strategy →
          </Link>
        </section>
      ) : null}

      {!plan ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">No plan for this week yet</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[640px]">
            Persona builds the week from your goal, pillars, cadence, audiences and accepted facts. Each task gets a
            reason before it gets a draft.
          </p>
          {ready ? <GeneratePlanForm brandId={brand.id} label="Build this week" /> : null}
        </section>
      ) : (
        <>
          <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-heading-6">What this week is for</h2>
                <p className="mt-2 max-w-[640px]">{plan.summary ?? 'No summary.'}</p>
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-3">
                  {process.env.OPENROUTER_API_KEY
                    ? 'Briefs are written with the model, using only your saved facts.'
                    : 'Built from your saved strategy. Add a model key for sharper briefs.'}
                </p>
              </div>
              <div className="space-y-2 text-right">
                <GeneratePlanForm brandId={brand.id} label="Build it again" />
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 max-w-[220px]">
                  This replaces the week and its decisions.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-heading-6">
                {tasks.length} task{tasks.length === 1 ? '' : 's'}
              </h2>
              <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                {tasks.filter((task) => task.status === 'approved' || task.status === 'done').length} approved ·{' '}
                {tasks.filter((task) => task.status === 'skipped').length} skipped
              </p>
            </div>

            {tasks.map((task) => (
              <article
                key={task.id}
                className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="badge badge-gray-light">{dayLabel(task.due_at)}</span>
                  <span className="badge badge-primary">{kindLabel[task.kind] ?? task.kind}</span>
                  {task.platform ? (
                    <span className="bg-ns-cyan-light text-secondary text-tagline-3 rounded-full px-3 py-1">
                      {task.platform === 'x' ? 'X' : 'LinkedIn'}
                    </span>
                  ) : null}
                  <span className={statusTone[task.status] ?? 'badge badge-gray-light'}>{task.status}</span>
                </div>
                <h3 className="text-heading-6 mt-4">{task.title}</h3>
                {task.brief ? <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-2">{task.brief}</p> : null}
                {task.reason ? (
                  <p className="text-tagline-2 text-secondary/50 dark:text-accent/50 mt-3">
                    <span className="text-secondary dark:text-accent font-medium">Why: </span>
                    {task.reason}
                  </p>
                ) : null}

                {task.status === 'proposed' ? (
                  <form action={setTaskStatus} className="mt-5 flex flex-wrap gap-2">
                    <input type="hidden" name="taskId" value={task.id} />
                    <input type="hidden" name="brandId" value={brand.id} />
                    <button
                      type="submit"
                      name="status"
                      value="approved"
                      className="btn btn-primary btn-sm dark:hover:btn-white">
                      <span>Approve</span>
                    </button>
                    <button type="submit" name="status" value="skipped" className="btn btn-white btn-sm dark:btn-transparent">
                      <span>Skip</span>
                    </button>
                  </form>
                ) : (
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    {task.status === 'approved' ? (
                      draftByTask.has(task.id) ? (
                        <Link
                          href={`/dashboard/brands/${brand.id}/content/${draftByTask.get(task.id)?.id}`}
                          className="btn btn-primary btn-sm dark:hover:btn-white">
                          <span>Open draft</span>
                        </Link>
                      ) : (
                        <Link
                          href={`/dashboard/brands/${brand.id}/content/new?task=${task.id}`}
                          className="btn btn-primary btn-sm dark:hover:btn-white">
                          <span>Write the draft</span>
                        </Link>
                      )
                    ) : null}
                    <form action={setTaskStatus}>
                      <input type="hidden" name="taskId" value={task.id} />
                      <input type="hidden" name="brandId" value={brand.id} />
                      <input type="hidden" name="status" value="proposed" />
                      <button type="submit" className="text-tagline-2 text-secondary/50 dark:text-accent/50">
                        Undo decision
                      </button>
                    </form>
                  </div>
                )}
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
