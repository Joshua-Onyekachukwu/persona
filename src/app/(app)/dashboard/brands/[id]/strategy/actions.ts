'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type StrategyState = { error?: string; message?: string };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/strategy`;
}

const strategyInput = z.object({
  brandId: z.string().uuid(),
  positioning: z.string().trim().max(600).optional(),
  pillars: z.string().trim().max(600).optional(),
  cadence: z.enum(['light', 'steady', 'heavy']),
});

export async function saveStrategy(_prev: StrategyState, formData: FormData): Promise<StrategyState> {
  const parsed = strategyInput.safeParse({
    brandId: text(formData, 'brandId'),
    positioning: text(formData, 'positioning'),
    pillars: text(formData, 'pillars'),
    cadence: text(formData, 'cadence') || 'steady',
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const pillars = (parsed.data.pillars ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);

  const supabase = await createClient();
  const { error } = await supabase.from('brand_strategies').upsert(
    {
      brand_id: parsed.data.brandId,
      positioning: parsed.data.positioning || null,
      pillars,
      cadence: { level: parsed.data.cadence },
    },
    { onConflict: 'brand_id' },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Strategy saved.' };
}

const goalInput = z.object({
  brandId: z.string().uuid(),
  title: z.string().trim().min(4, 'Use at least 4 characters.').max(200),
  metric: z.string().trim().max(200).optional(),
  targetDate: z.string().optional(),
});

export async function addGoal(_prev: StrategyState, formData: FormData): Promise<StrategyState> {
  const parsed = goalInput.safeParse({
    brandId: text(formData, 'brandId'),
    title: text(formData, 'title'),
    metric: text(formData, 'metric'),
    targetDate: text(formData, 'targetDate'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('user_goals').insert({
    brand_id: parsed.data.brandId,
    title: parsed.data.title,
    metric: parsed.data.metric || null,
    target_date: parsed.data.targetDate || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Goal added.' };
}

export async function closeGoal(formData: FormData): Promise<void> {
  const goalId = text(formData, 'goalId');
  const brandId = text(formData, 'brandId');
  const status = text(formData, 'status');
  if (!goalId || !brandId || !['done', 'dropped'].includes(status)) {
    return;
  }

  const supabase = await createClient();
  await supabase.from('user_goals').update({ status }).eq('id', goalId).eq('brand_id', brandId);
  revalidatePath(path(brandId));
}

const audienceInput = z.object({
  brandId: z.string().uuid(),
  name: z.string().trim().min(2, 'Use at least 2 characters.').max(80),
  description: z.string().trim().max(400).optional(),
  keywords: z.string().trim().max(300).optional(),
});

export async function addAudience(_prev: StrategyState, formData: FormData): Promise<StrategyState> {
  const parsed = audienceInput.safeParse({
    brandId: text(formData, 'brandId'),
    name: text(formData, 'name'),
    description: text(formData, 'description'),
    keywords: text(formData, 'keywords'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const keywords = (parsed.data.keywords ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);

  const supabase = await createClient();
  const { error } = await supabase.from('audience_segments').insert({
    brand_id: parsed.data.brandId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    keywords,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Audience added.' };
}

export async function setPublishPolicy(_prev: StrategyState, formData: FormData): Promise<StrategyState> {
  const brandId = text(formData, 'brandId');
  const level = text(formData, 'level');

  if (!brandId || !['ask', 'paused'].includes(level)) {
    return { error: 'Choose a valid level.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('autonomy_policies').upsert(
    {
      brand_id: brandId,
      action: 'publish',
      level,
      limits: {},
    },
    { onConflict: 'brand_id,action' },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(path(brandId));
  return { message: 'Publishing policy saved.' };
}
