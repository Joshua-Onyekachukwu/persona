'use server';

import { buildBrandContext } from '@/lib/agent/context';
import {
  buildDraftFromRows,
  buildDraftWithModel,
  checkDraft,
  loadRecentBodies,
  type DraftCheck,
  type DraftRef,
} from '@/lib/agent/draft';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export type DraftState = { error?: string; message?: string };

const platforms = ['x', 'linkedin'] as const;

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

// Audit rows are write-once and read-only for the owner, so the write uses the
// service role. A failed log must not break the user action.
async function logAudit(row: { brand_id: string; action: string; target: string; metadata?: Record<string, unknown> }) {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('audit_logs').insert({ actor: 'user', ...row });
    if (error) {
      console.error('audit log failed', error.message);
    }
  } catch (error) {
    console.error('audit log failed', error);
  }
}

function listPath(brandId: string) {
  return `/dashboard/brands/${brandId}/content`;
}

function draftPath(brandId: string, contentId: string) {
  return `${listPath(brandId)}/${contentId}`;
}

const createInput = z.object({
  brandId: z.string().uuid(),
  planTaskId: z.string().uuid().optional(),
  platform: z.enum(platforms),
  body: z.string().trim().min(1, 'Write the draft first.').max(3000),
});

export async function createDraft(_prev: DraftState, formData: FormData): Promise<DraftState> {
  const parsed = createInput.safeParse({
    brandId: text(formData, 'brandId'),
    planTaskId: text(formData, 'planTaskId') || undefined,
    platform: text(formData, 'platform') || 'linkedin',
    body: text(formData, 'body'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  // A person's own draft is checked too, but it does not need a citation.
  const db = supabase as unknown as Db;
  const context = await buildBrandContext(db, parsed.data.brandId, 'draft');
  const checks = context
    ? checkDraft({
        body: parsed.data.body,
        platform: parsed.data.platform,
        refs: [],
        context,
        previousBodies: await loadRecentBodies(db, parsed.data.brandId),
        requireCitations: false,
      })
    : [];

  const { data: draft, error } = await supabase
    .from('content_items')
    .insert({
      brand_id: parsed.data.brandId,
      platform: parsed.data.platform,
      kind: 'post',
      body: parsed.data.body,
      status: 'draft',
      plan_task_id: parsed.data.planTaskId ?? null,
      draft_source: 'person',
      draft_checks: checks,
    })
    .select('id')
    .single();

  if (error || !draft) {
    return { error: error?.message ?? 'Could not save the draft.' };
  }

  revalidatePath(listPath(parsed.data.brandId));
  redirect(draftPath(parsed.data.brandId, draft.id as string));
}

export async function saveDraft(_prev: DraftState, formData: FormData): Promise<DraftState> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  const body = text(formData, 'body');
  if (!brandId || !contentId || body.length === 0) {
    return { error: 'Write the draft first.' };
  }
  if (body.length > 3000) {
    return { error: 'Keep the draft under 3000 characters.' };
  }

  const supabase = await createClient();
  const db = supabase as unknown as Db;
  const { data: existing } = await supabase
    .from('content_items')
    .select('platform, context_refs, draft_source')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();

  const { error } = await supabase
    .from('content_items')
    .update({ body, version: Number(formData.get('version') ?? 1) + 1 })
    .eq('id', contentId)
    .eq('brand_id', brandId);

  if (error) {
    return { error: error.message };
  }

  // The text changed, so the checks run again. The stored result is what the
  // approval step reads.
  const platform = existing?.platform === 'x' ? 'x' : 'linkedin';
  const context = await buildBrandContext(db, brandId, 'draft');
  if (context) {
    const refs = ((existing?.context_refs ?? []) as DraftRef[]).filter(
      (ref) => ref && (ref.type === 'memory' || ref.type === 'claim') && typeof ref.id === 'string',
    );
    const checks = checkDraft({
      body,
      platform,
      refs,
      context,
      previousBodies: await loadRecentBodies(db, brandId),
      requireCitations: existing?.draft_source !== 'person',
    });
    await supabase.from('content_items').update({ draft_checks: checks }).eq('id', contentId).eq('brand_id', brandId);
  }

  revalidatePath(draftPath(brandId, contentId));
  return { message: 'Draft saved.' };
}

// Writes one draft from the saved context. A failed model call returns an
// error and the person keeps the composer; no filler text is written.
export async function generateDraft(_prev: DraftState, formData: FormData): Promise<DraftState> {
  const brandId = text(formData, 'brandId');
  const planTaskId = text(formData, 'planTaskId') || undefined;
  const platform: 'x' | 'linkedin' = text(formData, 'platform') === 'x' ? 'x' : 'linkedin';
  if (!brandId) {
    return { error: 'Brand is missing.' };
  }

  const supabase = await createClient();
  const db = supabase as unknown as Db;
  const { data: brand } = await supabase.from('brands').select('id').eq('id', brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const { data: task } = planTaskId
    ? await supabase
        .from('plan_tasks')
        .select('id, title, brief, platform')
        .eq('id', planTaskId)
        .eq('brand_id', brandId)
        .maybeSingle()
    : { data: null };

  const taskTitle = (task?.title as string | undefined) ?? 'Write one post from the saved facts';
  const taskBrief = (task?.brief as string | undefined) ?? taskTitle;

  const context = await buildBrandContext(db, brandId, 'draft', {
    topic: taskTitle,
    taskBrief,
    platform,
  });
  if (!context) {
    return { error: 'Could not load the brand context.' };
  }

  const input = {
    taskTitle,
    taskBrief,
    platform,
    previousBodies: await loadRecentBodies(db, brandId),
  };
  const generated = (await buildDraftWithModel(context, input)) ?? buildDraftFromRows(context, input);

  if (!generated) {
    return { error: 'There is no saved fact to draft from yet. Add a claim or a memory row, or write the draft yourself.' };
  }

  const { data: draft, error } = await supabase
    .from('content_items')
    .insert({
      brand_id: brandId,
      platform,
      kind: 'post',
      body: generated.body,
      status: 'draft',
      plan_task_id: planTaskId ?? null,
      draft_source: generated.source,
      context_refs: generated.refs,
      draft_checks: generated.checks,
    })
    .select('id')
    .single();

  if (error || !draft) {
    return { error: error?.message ?? 'Could not save the draft.' };
  }

  await logAudit({
    brand_id: brandId,
    action: 'draft_generated',
    target: draft.id as string,
    metadata: { refs: generated.refs.length, failedChecks: generated.checks.filter((check: DraftCheck) => !check.ok).length },
  });

  revalidatePath(listPath(brandId));
  redirect(draftPath(brandId, draft.id as string));
}

export async function requestApproval(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  if (!brandId || !contentId) {
    return;
  }

  const supabase = await createClient();
  const { data: draft } = await supabase
    .from('content_items')
    .select('id, body, platform, status, draft_checks')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!draft || draft.status === 'approved' || draft.status === 'handoff') {
    return;
  }

  // A failed check holds the draft. The person fixes the text first.
  const failed = ((draft.draft_checks ?? []) as DraftCheck[]).filter((check) => !check.ok);
  if (failed.length > 0) {
    return;
  }

  const { data: policy } = await supabase
    .from('autonomy_policies')
    .select('level')
    .eq('brand_id', brandId)
    .eq('action', 'publish')
    .maybeSingle();

  if (policy?.level === 'paused') {
    return;
  }

  await supabase.from('approval_requests').insert({
    brand_id: brandId,
    action: 'publish',
    platform: draft.platform,
    payload: { contentId, body: draft.body },
    risk: 'low',
    status: 'pending',
  });

  await supabase.from('content_items').update({ status: 'in_review' }).eq('id', contentId).eq('brand_id', brandId);
  await logAudit({
    brand_id: brandId,
    action: 'approval_requested',
    target: contentId,
    metadata: { platform: draft.platform },
  });

  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(listPath(brandId));
}

export async function decideApproval(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  const decision = text(formData, 'decision');
  if (!brandId || !contentId || !['approved', 'rejected'].includes(decision)) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: request } = await supabase
    .from('approval_requests')
    .select('id, payload')
    .eq('brand_id', brandId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!request) {
    return;
  }

  await supabase.from('approval_decisions').insert({
    request_id: request.id,
    brand_id: brandId,
    decision,
    decided_by: user?.id ?? null,
  });
  await supabase.from('approval_requests').update({ status: decision }).eq('id', request.id);

  const contentStatus = decision === 'approved' ? 'approved' : 'draft';
  const { data: draft } = await supabase
    .from('content_items')
    .update({ status: contentStatus })
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .select('plan_task_id')
    .maybeSingle();

  if (decision === 'approved' && draft?.plan_task_id) {
    await supabase.from('plan_tasks').update({ status: 'done' }).eq('id', draft.plan_task_id).eq('brand_id', brandId);
  }

  await logAudit({
    brand_id: brandId,
    action: decision === 'approved' ? 'draft_approved' : 'draft_rejected',
    target: contentId,
  });

  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(listPath(brandId));
}

export async function markHandoff(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  if (!brandId || !contentId) {
    return;
  }

  const supabase = await createClient();
  const { data: draft } = await supabase
    .from('content_items')
    .select('id, platform, status')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!draft || draft.status !== 'approved') {
    return;
  }

  await supabase.from('content_items').update({ status: 'handoff' }).eq('id', contentId).eq('brand_id', brandId);
  await logAudit({
    brand_id: brandId,
    action: 'manual_handoff',
    target: contentId,
    metadata: { platform: draft.platform },
  });

  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(listPath(brandId));
}
