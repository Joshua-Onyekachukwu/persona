'use server';

import { scheduleContent } from '@/lib/agent/calendar';
import { buildBrandContext } from '@/lib/agent/context';
import {
  buildDraftFromRows,
  buildDraftWithModel,
  checkDraft,
  learnFromRejection,
  loadRecentBodies,
  verifyDraftSources,
  type DraftCheck,
  type DraftRef,
} from '@/lib/agent/draft';
import { notify } from '@/lib/agent/notifications';
import { checkRateLimit } from '@/lib/agent/rate-limit';
import { savePostMetrics } from '@/lib/agent/reports';
import { publishApprovedContent } from '@/lib/integrations/publish';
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
  const refs = ((existing?.context_refs ?? []) as DraftRef[]).filter(
    (ref) => ref && (ref.type === 'memory' || ref.type === 'claim') && typeof ref.id === 'string',
  );
  const checks = await verifyDraftSources(db, brandId, {
    body,
    platform,
    refs,
    draftSource: (existing?.draft_source as string | null) ?? null,
    previousBodies: await loadRecentBodies(db, brandId),
  });
  await supabase.from('content_items').update({ draft_checks: checks }).eq('id', contentId).eq('brand_id', brandId);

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

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, brandId, 'draft', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return { error: limit.error ?? 'Too many drafts in a short time.' };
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
    .select('id, body, platform, status, draft_checks, context_refs, draft_source')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!draft || draft.status === 'approved' || draft.status === 'handoff') {
    return;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, brandId, 'publish', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return;
  }

  // The checks run again against the current rows. A cited row that changed,
  // a removed memory or a new unsourced number holds the draft.
  const platform = draft.platform === 'x' ? 'x' : 'linkedin';
  const refs = ((draft.context_refs ?? []) as DraftRef[]).filter(
    (ref) => ref && (ref.type === 'memory' || ref.type === 'claim') && typeof ref.id === 'string',
  );
  const checks = await verifyDraftSources(supabase as unknown as Db, brandId, {
    body: draft.body as string,
    platform,
    refs,
    draftSource: (draft.draft_source as string | null) ?? null,
    previousBodies: await loadRecentBodies(supabase as unknown as Db, brandId),
  });
  await supabase.from('content_items').update({ draft_checks: checks }).eq('id', contentId).eq('brand_id', brandId);

  const failed = checks.filter((check) => !check.ok);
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
  await notify(supabase, brandId, {
    kind: 'approval',
    title: 'A draft is waiting for approval',
    body: 'Open the draft to approve or reject it.',
    dedupeKey: `approval:${contentId}`,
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

  const { data: pendingRequests } = await supabase
    .from('approval_requests')
    .select('id, payload')
    .eq('brand_id', brandId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(50);
  const request = ((pendingRequests ?? []) as { id: string; payload: { contentId?: string } | null }[]).find(
    (row) => row.payload?.contentId === contentId,
  );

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
    .select('plan_task_id, platform, kind')
    .maybeSingle();

  if (decision === 'approved' && draft?.plan_task_id) {
    await supabase.from('plan_tasks').update({ status: 'done' }).eq('id', draft.plan_task_id).eq('brand_id', brandId);
  }

  await logAudit({
    brand_id: brandId,
    action: decision === 'approved' ? 'draft_approved' : 'draft_rejected',
    target: contentId,
  });

  if (decision === 'rejected') {
    const lesson = await learnFromRejection(supabase as unknown as Db, brandId, contentId);
    await supabase.from('agent_activity').insert({
      brand_id: brandId,
      kind: 'lesson',
      summary: lesson.lesson
        ? `Rejection saved as a lesson: ${lesson.lesson}. The next plan leaves that topic out.`
        : 'Draft rejected. The text stays private.',
      ref_id: contentId,
    });
    await notify(supabase, brandId, {
      kind: 'info',
      title: 'Draft rejected',
      body: lesson.lesson ?? 'The draft stays private.',
      dedupeKey: `rejected:${contentId}`,
    });
  } else {
    // Approval is the person's decision. Publishing then runs the permission
    // gate, the draft checks and the platform API. Without an app key or an
    // active account, the draft stays approved for a copy and a handoff.
    let published = false;
    let body = 'Copy the text to the platform, or mark it as handed off.';
    if (draft?.kind === 'post') {
      const result = await publishApprovedContent(supabase as unknown as Db, brandId, contentId, {
        trigger: 'user',
        actorId: user?.id ?? null,
      });
      published = result.ok;
      if (!result.ok) {
        body =
          result.status === 'no_account' || result.status === 'not_configured'
            ? 'Copy the text to the platform, or connect an account and press Publish.'
            : 'Publishing did not finish. Open the draft to see the reason or hand it off.';
      }
    }
    if (!published) {
      await notify(supabase, brandId, {
        kind: 'info',
        title: 'Draft approved',
        body,
        dedupeKey: `approved:${contentId}`,
      });
    }
  }

  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(listPath(brandId));
}

export async function publishDraft(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  if (!brandId || !contentId) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', brandId).maybeSingle();
  if (!brand) {
    return;
  }

  const result = await publishApprovedContent(supabase as unknown as Db, brandId, contentId, {
    trigger: 'user',
    actorId: user?.id ?? null,
  });

  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(listPath(brandId));
  revalidatePath(`/dashboard/brands/${brandId}/calendar`);
  redirect(`${draftPath(brandId, contentId)}?publish=${result.ok ? 'published' : result.status}`);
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

export async function scheduleDraft(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const contentId = text(formData, 'contentId');
  const scheduledFor = text(formData, 'scheduledFor');
  if (!brandId || !contentId) {
    return;
  }

  const supabase = await createClient();
  await scheduleContent(supabase as unknown as Db, brandId, contentId, scheduledFor || null);
  revalidatePath(draftPath(brandId, contentId));
  revalidatePath(`/dashboard/brands/${brandId}/calendar`);
}

const metricsInput = z.object({
  brandId: z.string().uuid(),
  contentId: z.string().uuid(),
  views: z.coerce.number().int().min(0).max(1_000_000_000),
  likes: z.coerce.number().int().min(0).max(1_000_000_000),
  replies: z.coerce.number().int().min(0).max(1_000_000_000),
  reposts: z.coerce.number().int().min(0).max(1_000_000_000),
});

export async function saveMetrics(_prev: DraftState, formData: FormData): Promise<DraftState> {
  const parsed = metricsInput.safeParse({
    brandId: text(formData, 'brandId'),
    contentId: text(formData, 'contentId'),
    views: text(formData, 'views') || 0,
    likes: text(formData, 'likes') || 0,
    replies: text(formData, 'replies') || 0,
    reposts: text(formData, 'reposts') || 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the numbers.' };
  }

  const supabase = await createClient();
  const result = await savePostMetrics(supabase as unknown as Db, parsed.data.brandId, parsed.data.contentId, {
    views: parsed.data.views,
    likes: parsed.data.likes,
    replies: parsed.data.replies,
    reposts: parsed.data.reposts,
  });
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(draftPath(parsed.data.brandId, parsed.data.contentId));
  return { message: 'Metrics saved. The weekly review reads them.' };
}
