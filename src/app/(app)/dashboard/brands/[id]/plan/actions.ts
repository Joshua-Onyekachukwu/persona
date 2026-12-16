'use server';

import { buildPlan, currentWeekStart, loadPlanContext, type SupabaseLike } from '@/lib/agent/plan';
import { checkRateLimit } from '@/lib/agent/rate-limit';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type PlanState = { error?: string; message?: string };

const brandInput = z.object({ brandId: z.string().uuid() });

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/plan`;
}

export async function generatePlan(_prev: PlanState, formData: FormData): Promise<PlanState> {
  const parsed = brandInput.safeParse({ brandId: text(formData, 'brandId') });
  if (!parsed.success) {
    return { error: 'Brand is missing.' };
  }
  const brandId = parsed.data.brandId;

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, brandId, 'plan', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return { error: limit.error ?? 'Too many plan runs in a short time.' };
  }

  const weekStart = currentWeekStart();
  const context = await loadPlanContext(supabase as unknown as SupabaseLike, brandId);
  const draft = await buildPlan(context, weekStart);

  const { data: existing } = await supabase
    .from('weekly_plans')
    .select('id')
    .eq('brand_id', brandId)
    .eq('week_start', weekStart)
    .maybeSingle();

  if (existing) {
    const { error: deleteError } = await supabase.from('weekly_plans').delete().eq('id', existing.id);
    if (deleteError) {
      return { error: deleteError.message };
    }
  }

  const { data: plan, error } = await supabase
    .from('weekly_plans')
    .insert({ brand_id: brandId, week_start: weekStart, status: 'draft', summary: draft.summary })
    .select('id')
    .single();

  if (error || !plan) {
    return { error: error?.message ?? 'Could not save the plan.' };
  }

  const rows = draft.tasks.map((task) => ({
    plan_id: plan.id,
    brand_id: brandId,
    kind: task.kind,
    title: task.title,
    brief: task.brief,
    reason: task.reason,
    platform: task.platform,
    due_at: task.dueAt,
    status: 'proposed',
  }));

  const { error: taskError } = await supabase.from('plan_tasks').insert(rows);
  if (taskError) {
    return { error: taskError.message };
  }

  await supabase.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'plan',
    summary:
      draft.source === 'model'
        ? `Wrote a plan with the model: ${draft.tasks.length} tasks for the week of ${weekStart}.`
        : `Built a plan from the saved strategy: ${draft.tasks.length} tasks for the week of ${weekStart}.`,
    ref_id: plan.id,
  });

  revalidatePath(path(brandId));
  return {
    message:
      draft.source === 'model'
        ? 'Plan written with the model.'
        : 'Plan built from your saved strategy. Add a model key for sharper briefs.',
  };
}

export async function setTaskStatus(formData: FormData): Promise<void> {
  const taskId = text(formData, 'taskId');
  const brandId = text(formData, 'brandId');
  const status = text(formData, 'status');
  if (!taskId || !brandId || !['approved', 'skipped', 'proposed'].includes(status)) {
    return;
  }

  const supabase = await createClient();
  await supabase.from('plan_tasks').update({ status }).eq('id', taskId).eq('brand_id', brandId);

  const { data: plan } = await supabase.from('weekly_plans').select('id').eq('brand_id', brandId).order('created_at', {
    ascending: false,
  }).limit(1);

  const planId = plan?.[0]?.id as string | undefined;
  if (planId) {
    const { data: tasks } = await supabase.from('plan_tasks').select('status').eq('plan_id', planId);
    const rows = tasks ?? [];
    const decided = rows.length > 0 && rows.every((row) => row.status !== 'proposed');
    const anyApproved = rows.some((row) => row.status === 'approved');
    await supabase
      .from('weekly_plans')
      .update({ status: decided && anyApproved ? 'approved' : 'draft' })
      .eq('id', planId);
  }

  revalidatePath(path(brandId));
}
