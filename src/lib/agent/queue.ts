import type { Db } from '@/lib/supabase/db';

export type QueueStatus = 'queued' | 'leased' | 'done' | 'failed' | 'stopped_limit' | 'paused';

export type QueueRow = {
  id: string;
  brand_id: string;
  task_type: string;
  payload: Record<string, unknown>;
  status: QueueStatus;
  run_after: string;
  lease_until: string | null;
  locked_by: string | null;
  attempts: number;
  max_attempts: number;
  steps: number;
  tokens: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskResult = {
  ok: boolean;
  error?: string;
  stoppedLimit?: boolean;
  steps?: number;
  tokens?: number;
};

export type TaskHandler = (row: QueueRow) => Promise<TaskResult>;

const defaultLeaseMs = 2 * 60 * 1000;
const maxBackoffMs = 30 * 60 * 1000;

function backoffMs(attempts: number): number {
  return Math.min(60_000 * 2 ** Math.max(attempts - 1, 0), maxBackoffMs);
}

async function brandPaused(db: Db, brandId: string): Promise<boolean> {
  const { data } = await db.from('brand_settings').select('paused').eq('brand_id', brandId).maybeSingle();
  return Boolean(data?.paused);
}

// Adds one job. A paused brand puts the job in paused, so queued work is kept
// and resumes with the switch.
export async function enqueue(
  db: Db,
  brandId: string,
  taskType: string,
  payload: Record<string, unknown> = {},
  options: { runAfter?: Date; maxAttempts?: number } = {},
): Promise<{ row?: QueueRow; error?: string }> {
  const paused = await brandPaused(db, brandId);
  const { data, error } = await db
    .from('agent_queue')
    .insert({
      brand_id: brandId,
      task_type: taskType,
      payload,
      status: paused ? 'paused' : 'queued',
      run_after: (options.runAfter ?? new Date()).toISOString(),
      max_attempts: options.maxAttempts ?? 2,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message ?? 'Could not enqueue the job.' };
  }
  return { row: data as QueueRow };
}

// Leases the next ready job. A killed worker leaves a leased row behind; when
// the lease expires another worker takes it, tries again with the same row and
// no duplicate job is made.
export async function leaseNext(
  db: Db,
  workerId: string,
  options: { now?: Date; leaseMs?: number } = {},
): Promise<{ row?: QueueRow; error?: string }> {
  const now = options.now ?? new Date();
  const leaseUntil = new Date(now.getTime() + (options.leaseMs ?? defaultLeaseMs)).toISOString();

  const { data: candidates, error } = await db
    .from('agent_queue')
    .select('*')
    .in('status', ['queued', 'leased'])
    .order('run_after', { ascending: true })
    .limit(20);
  if (error) {
    return { error: error.message };
  }

  for (const candidate of (candidates ?? []) as QueueRow[]) {
    if (candidate.status === 'queued' && new Date(candidate.run_after).getTime() > now.getTime()) {
      continue;
    }
    if (candidate.status === 'leased' && candidate.lease_until && new Date(candidate.lease_until).getTime() > now.getTime()) {
      continue;
    }

    if (await brandPaused(db, candidate.brand_id)) {
      await db
        .from('agent_queue')
        .update({ status: 'paused', lease_until: null, locked_by: null })
        .eq('id', candidate.id)
        .eq('status', candidate.status)
        .eq('attempts', candidate.attempts);
      continue;
    }

    // A lease that expired after the last allowed attempt fails instead of
    // running again forever.
    if (candidate.attempts >= candidate.max_attempts) {
      await db
        .from('agent_queue')
        .update({
          status: 'failed',
          last_error: candidate.last_error ?? 'The lease expired and the attempts are used up.',
          lease_until: null,
          locked_by: null,
        })
        .eq('id', candidate.id)
        .eq('status', candidate.status)
        .eq('attempts', candidate.attempts);
      continue;
    }

    const { data: leased, error: leaseError } = await db
      .from('agent_queue')
      .update({
        status: 'leased',
        locked_by: workerId,
        lease_until: leaseUntil,
        attempts: candidate.attempts + 1,
      })
      .eq('id', candidate.id)
      .eq('status', candidate.status)
      .eq('attempts', candidate.attempts)
      .select('*')
      .maybeSingle();

    if (leaseError) {
      return { error: leaseError.message };
    }
    if (leased) {
      return { row: leased as QueueRow };
    }
  }

  return {};
}

export async function completeLease(
  db: Db,
  row: QueueRow,
  workerId: string,
  usage: { steps?: number; tokens?: number } = {},
): Promise<{ error?: string }> {
  const { error } = await db
    .from('agent_queue')
    .update({
      status: 'done',
      lease_until: null,
      locked_by: null,
      last_error: null,
      steps: row.steps + (usage.steps ?? 0),
      tokens: row.tokens + (usage.tokens ?? 0),
    })
    .eq('id', row.id)
    .eq('status', 'leased')
    .eq('locked_by', workerId);
  return error ? { error: error.message } : {};
}

// A failed attempt retries with backoff until max_attempts. A budget stop
// does not retry.
export async function failLease(
  db: Db,
  row: QueueRow,
  workerId: string,
  reason: string,
  options: { stoppedLimit?: boolean; now?: Date; steps?: number; tokens?: number } = {},
): Promise<{ status?: QueueStatus; runAfter?: string; error?: string }> {
  const now = options.now ?? new Date();
  const error = reason.slice(0, 500);
  let patch: Record<string, unknown>;

  if (options.stoppedLimit) {
    patch = { status: 'stopped_limit', lease_until: null, locked_by: null, last_error: error };
  } else if (row.attempts >= row.max_attempts) {
    patch = { status: 'failed', lease_until: null, locked_by: null, last_error: error };
  } else {
    const runAfter = new Date(now.getTime() + backoffMs(row.attempts)).toISOString();
    patch = {
      status: 'queued',
      lease_until: null,
      locked_by: null,
      last_error: error,
      run_after: runAfter,
    };
  }

  patch.steps = row.steps + (options.steps ?? 0);
  patch.tokens = row.tokens + (options.tokens ?? 0);

  const { error: updateError } = await db
    .from('agent_queue')
    .update(patch)
    .eq('id', row.id)
    .eq('status', 'leased')
    .eq('locked_by', workerId);

  if (updateError) {
    return { error: updateError.message };
  }
  return { status: patch.status as QueueStatus, runAfter: patch.run_after as string | undefined };
}

export type DrainSummary = {
  processed: number;
  done: number;
  failed: number;
  stoppedLimit: number;
  retried: number;
  results: { id: string; task: string; status: string; error?: string }[];
};

// Runs ready jobs one at a time through their handler. Handlers are code; a
// task type with no handler fails and is named in last_error.
export async function drainQueue(
  db: Db,
  handlers: Record<string, TaskHandler>,
  options: { workerId?: string; maxItems?: number; now?: Date; leaseMs?: number; maxStepsPerTask?: number; maxTokensPerTask?: number } = {},
): Promise<DrainSummary> {
  const workerId = options.workerId ?? 'worker';
  const maxItems = options.maxItems ?? 10;
  const maxSteps = options.maxStepsPerTask ?? 20;
  const maxTokens = options.maxTokensPerTask ?? 40_000;
  const summary: DrainSummary = { processed: 0, done: 0, failed: 0, stoppedLimit: 0, retried: 0, results: [] };

  for (let index = 0; index < maxItems; index += 1) {
    const { row, error } = await leaseNext(db, workerId, { now: options.now, leaseMs: options.leaseMs });
    if (error) {
      summary.results.push({ id: 'none', task: 'lease', status: 'error', error });
      break;
    }
    if (!row) {
      break;
    }
    summary.processed += 1;

    const handler = handlers[row.task_type];
    let result: TaskResult;
    if (!handler) {
      result = { ok: false, error: `No handler for task type ${row.task_type}.` };
    } else {
      try {
        result = await handler(row);
      } catch (caught) {
        result = { ok: false, error: caught instanceof Error ? caught.message : 'The task failed.' };
      }
    }

    const overStepBudget = (result.steps ?? 0) > maxSteps;
    const overTokenBudget = (result.tokens ?? 0) > maxTokens;
    if (overStepBudget || overTokenBudget) {
      result = {
        ok: false,
        stoppedLimit: true,
        steps: result.steps,
        tokens: result.tokens,
        error: overStepBudget ? `Step budget reached (${maxSteps}).` : `Token budget reached (${maxTokens}).`,
      };
    }

    if (result.ok) {
      await completeLease(db, row, workerId, { steps: result.steps, tokens: result.tokens });
      summary.done += 1;
      summary.results.push({ id: row.id, task: row.task_type, status: 'done' });
      continue;
    }

    const failed = await failLease(db, row, workerId, result.error ?? 'The task failed.', {
      stoppedLimit: result.stoppedLimit,
      now: options.now,
      steps: result.steps,
      tokens: result.tokens,
    });
    const status = failed.status ?? 'failed';
    if (status === 'stopped_limit') {
      summary.stoppedLimit += 1;
    } else if (status === 'queued') {
      summary.retried += 1;
    } else {
      summary.failed += 1;
    }
    summary.results.push({ id: row.id, task: row.task_type, status, error: result.error });
  }

  return summary;
}

export async function listQueue(db: Db, brandId: string, limit = 30): Promise<QueueRow[]> {
  const { data } = await db
    .from('agent_queue')
    .select('*')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as QueueRow[];
}
