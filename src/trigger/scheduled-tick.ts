import { logger, schedules } from '@trigger.dev/sdk';
import { createClient } from '@supabase/supabase-js';
import { runScheduledTick } from '@/lib/agent/jobs';
import type { Db } from '@/lib/supabase/db';

function db(): Db {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase env is missing in the Trigger worker.');
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as unknown as Db;
}

// Runs every hour. The job reads each brand's timezone and enqueues the daily
// line at 18:00, the weekly review on Monday at 07:00 and the monthly check on
// the first Monday at 07:00. It then drains the queue.
export const scheduledTick = schedules.task({
  id: 'scheduled-tick',
  cron: '0 * * * *',
  run: async () => {
    const result = await runScheduledTick(db());
    logger.info('Scheduled tick finished', {
      enqueued: result.enqueued,
      processed: result.drained.processed,
      done: result.drained.done,
      failed: result.drained.failed,
      stoppedLimit: result.drained.stoppedLimit,
      errors: result.errors,
    });
    return result;
  },
});
