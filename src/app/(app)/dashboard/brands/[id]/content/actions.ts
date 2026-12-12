'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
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

  const { data: draft, error } = await supabase
    .from('content_items')
    .insert({
      brand_id: parsed.data.brandId,
      platform: parsed.data.platform,
      kind: 'post',
      body: parsed.data.body,
      status: 'draft',
      plan_task_id: parsed.data.planTaskId ?? null,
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
  const { error } = await supabase
    .from('content_items')
    .update({ body, version: Number(formData.get('version') ?? 1) + 1 })
    .eq('id', contentId)
    .eq('brand_id', brandId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(draftPath(brandId, contentId));
  return { message: 'Draft saved.' };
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
    .select('id, body, platform, status')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!draft || draft.status === 'approved' || draft.status === 'handoff') {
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
