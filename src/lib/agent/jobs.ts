import { getSettings, localParts } from '@/lib/agent/autonomy';
import { runDueContent } from '@/lib/agent/calendar';
import { drainQueue, enqueue, type TaskHandler } from '@/lib/agent/queue';
import { buildDailyLine, buildMonthlyCheck, buildWeeklyReview } from '@/lib/agent/reports';
import { runPillarWatch } from '@/lib/agent/research';
import { refreshExpiringTokens } from '@/lib/integrations/token-refresh';
import type { Db } from '@/lib/supabase/db';

export const jobHandlers: Record<string, TaskHandler> = {
  daily_report: async (row) => {
    const result = await buildDailyLine(dbFor(), row.brand_id);
    return result.error ? { ok: false, error: result.error, steps: 1 } : { ok: true, steps: 1 };
  },
  weekly_report: async (row) => {
    const result = await buildWeeklyReview(dbFor(), row.brand_id);
    return result.error ? { ok: false, error: result.error, steps: 1 } : { ok: true, steps: 1 };
  },
  monthly_check: async (row) => {
    const result = await buildMonthlyCheck(dbFor(), row.brand_id);
    return result.error ? { ok: false, error: result.error, steps: 1 } : { ok: true, steps: 1 };
  },
  schedule_due: async (row) => {
    // Refresh tokens that expire within the hour before due content runs.
    await refreshExpiringTokens(dbFor(), row.brand_id);
    const result = await runDueContent(dbFor(), row.brand_id);
    return result.errors.length > 0
      ? { ok: false, error: result.errors[0], steps: 1 }
      : { ok: true, steps: 1 };
  },
  pillar_watch: async (row) => {
    const result = await runPillarWatch(dbFor(), row.brand_id, 5);
    if (result.error) {
      return { ok: false, error: result.error, steps: 1 };
    }
    return { ok: true, steps: 1 };
  },
};

// The handler receives the row; the db client is passed through a module
// variable so the handler map stays a plain object.
let currentDb: Db | null = null;

function dbFor(): Db {
  if (!currentDb) {
    throw new Error('The job database is not set.');
  }
  return currentDb;
}

export async function drainJobs(
  db: Db,
  options: { workerId?: string; maxItems?: number; now?: Date } = {},
) {
  currentDb = db;
  try {
    return await drainQueue(db, jobHandlers, options);
  } finally {
    currentDb = null;
  }
}

async function alreadyQueued(db: Db, brandId: string, taskType: string, sinceIso: string): Promise<boolean> {
  const { data } = await db
    .from('agent_queue')
    .select('id')
    .eq('brand_id', brandId)
    .eq('task_type', taskType)
    .in('status', ['queued', 'leased', 'paused'])
    .gte('created_at', sinceIso)
    .limit(1);
  return (data ?? []).length > 0;
}

// Runs every hour. It enqueues the work that is due in the brand's own
// timezone, then drains the queue. A duplicate enqueue is skipped.
export async function enqueueScheduledWork(
  db: Db,
  now = new Date(),
): Promise<{ brands: number; enqueued: number; errors: string[] }> {
  const { data: brands } = await db.from('brands').select('id').limit(500);
  const errors: string[] = [];
  let enqueued = 0;

  for (const brand of (brands ?? []) as { id: string }[]) {
    const settings = await getSettings(db, brand.id);
    const parts = localParts(now, settings.timezone);
    const dayStart = `${parts.date}T00:00:00.000Z`;
    const hourStart = new Date(now);
    hourStart.setUTCMinutes(0, 0, 0);

    const jobs: string[] = [];
    if (parts.hour === 18) {
      jobs.push('daily_report');
    }
    if (parts.weekday === 'Mon' && parts.hour === 7) {
      jobs.push('weekly_report');
      if (Number(parts.date.slice(8, 10)) <= 7) {
        jobs.push('monthly_check');
      }
    }
    jobs.push('schedule_due');

    for (const taskType of jobs) {
      const since = taskType === 'schedule_due' ? hourStart.toISOString() : dayStart;
      if (await alreadyQueued(db, brand.id, taskType, since)) {
        continue;
      }
      // Schedule the job at the tick time so the drain below can lease it at
      // once. Without this, run_after is a few seconds after the tick clock
      // and the job waits for the next tick.
      const result = await enqueue(db, brand.id, taskType, { scheduled: true }, { runAfter: now });
      if (result.error) {
        errors.push(`${brand.id}: ${result.error}`);
      } else {
        enqueued += 1;
      }
    }
  }

  return { brands: (brands ?? []).length, enqueued, errors };
}

export async function runScheduledTick(
  db: Db,
  now = new Date(),
): Promise<{ enqueued: number; drained: Awaited<ReturnType<typeof drainJobs>>; errors: string[] }> {
  const scheduled = await enqueueScheduledWork(db, now);
  const drained = await drainJobs(db, { workerId: `tick-${now.toISOString()}`, maxItems: 20, now });
  return { enqueued: scheduled.enqueued, drained, errors: scheduled.errors };
}
