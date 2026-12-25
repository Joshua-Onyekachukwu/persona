import type { Db } from '@/lib/supabase/db';

export type RateRule = { limit: number; windowMs: number };

const MINUTE = 60 * 1000;

// Burst limits per brand (and per user when an id is passed). They stop a
// loop or a double click from spending search or model credit forever.
export const rateLimits: Record<string, RateRule> = {
  research: { limit: 30, windowMs: 60 * MINUTE },
  people: { limit: 10, windowMs: 60 * MINUTE },
  draft: { limit: 20, windowMs: 60 * MINUTE },
  plan: { limit: 10, windowMs: 60 * MINUTE },
  chat: { limit: 60, windowMs: 60 * MINUTE },
  publish: { limit: 20, windowMs: 60 * MINUTE },
  onboarding: { limit: 10, windowMs: 60 * MINUTE },
};

export type RateResult = {
  allowed: boolean;
  used: number;
  limit: number;
  resetAt: string;
  error?: string;
};

// Counts recent events in the window. An allowed call writes one event; a
// rejected call writes nothing and does not extend the window.
export async function checkRateLimit(
  db: Db,
  brandId: string,
  bucket: string,
  options: { userId?: string | null; now?: Date; rule?: Partial<RateRule> } = {},
): Promise<RateResult> {
  const base = rateLimits[bucket] ?? { limit: 60, windowMs: 60 * MINUTE };
  const rule: RateRule = {
    limit: options.rule?.limit ?? base.limit,
    windowMs: options.rule?.windowMs ?? base.windowMs,
  };
  const now = options.now ?? new Date();
  const since = new Date(now.getTime() - rule.windowMs).toISOString();
  const resetAt = new Date(new Date(since).getTime() + rule.windowMs).toISOString();

  const { count, error } = await db
    .from('rate_events')
    .select('id', { count: 'exact', head: true })
    .eq('brand_id', brandId)
    .eq('bucket', bucket)
    .gte('created_at', since);

  if (error) {
    return { allowed: false, used: 0, limit: rule.limit, resetAt, error: error.message };
  }

  let used = count ?? 0;

  if (options.userId) {
    const { count: userCount } = await db
      .from('rate_events')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brandId)
      .eq('bucket', bucket)
      .eq('user_id', options.userId)
      .gte('created_at', since);
    used = Math.max(used, userCount ?? 0);
  }

  if (used >= rule.limit) {
    return {
      allowed: false,
      used,
      limit: rule.limit,
      resetAt,
      error: `Too many requests in a short time. Try again after ${resetAt.slice(11, 16)} UTC.`,
    };
  }

  await db.from('rate_events').insert({
    brand_id: brandId,
    user_id: options.userId ?? null,
    bucket,
    created_at: now.toISOString(),
  });

  return { allowed: true, used: used + 1, limit: rule.limit, resetAt };
}
