import { logger, task } from '@trigger.dev/sdk';
import { createClient } from '@supabase/supabase-js';
import { drainJobs } from '@/lib/agent/jobs';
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

// Drains ready jobs from agent_queue. A killed worker leaves a lease behind;
// the next run takes the same row after the lease expires.
export const queueDrain = task({
  id: 'queue-drain',
  maxDuration: 300,
  run: async () => {
    const summary = await drainJobs(db(), { workerId: 'trigger-queue-drain', maxItems: 20 });
    logger.info('Queue drain finished', summary);
    return summary;
  },
});
