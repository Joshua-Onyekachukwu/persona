import { evaluateGate } from '@/lib/agent/autonomy';
import { writeAudit } from '@/lib/agent/audit';
import { loadRecentBodies, verifyDraftSources, type DraftRef } from '@/lib/agent/draft';
import { notify } from '@/lib/agent/notifications';
import { platformReady, publishApprovedContent } from '@/lib/integrations/publish';
import type { Db } from '@/lib/supabase/db';

export type ScheduledContent = {
  id: string;
  platform: string | null;
  kind: string;
  body: string;
  status: string;
  scheduled_for: string;
  draft_source: string | null;
  context_refs: DraftRef[] | null;
  draft_checks: { ok?: boolean }[] | null;
};

export async function scheduleContent(
  db: Db,
  brandId: string,
  contentId: string,
  scheduledFor: string | null,
): Promise<{ error?: string }> {
  const { data: content } = await db
    .from('content_items')
    .select('id, status')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!content) {
    return { error: 'Draft not found.' };
  }
  if (!['draft', 'in_review', 'approved'].includes(content.status as string)) {
    return { error: 'Only a draft, a draft in review or an approved draft can go on the calendar.' };
  }

  let value: string | null = null;
  if (scheduledFor) {
    const date = new Date(scheduledFor);
    if (Number.isNaN(date.getTime())) {
      return { error: 'Choose a valid date and time.' };
    }
    value = date.toISOString();
  }

  const { error } = await db
    .from('content_items')
    .update({ scheduled_for: value })
    .eq('id', contentId)
    .eq('brand_id', brandId);
  if (error) {
    return { error: error.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: value ? 'content_scheduled' : 'content_unscheduled',
    target: contentId,
    metadata: { scheduled_for: value },
  });
  return {};
}

export async function listScheduledContent(db: Db, brandId: string): Promise<ScheduledContent[]> {
  const { data } = await db
    .from('content_items')
    .select('id, platform, kind, body, status, scheduled_for, draft_source, context_refs, draft_checks')
    .eq('brand_id', brandId)
    .not('scheduled_for', 'is', null)
    .order('scheduled_for', { ascending: true })
    .limit(100);
  return (data ?? []) as ScheduledContent[];
}

async function pendingApprovalFor(db: Db, brandId: string, contentId: string): Promise<boolean> {
  const { data } = await db
    .from('approval_requests')
    .select('id, payload')
    .eq('brand_id', brandId)
    .eq('status', 'pending')
    .limit(50);
  return ((data ?? []) as { payload: { contentId?: string } | null }[]).some(
    (row) => row.payload?.contentId === contentId,
  );
}

export type DueResult = {
  checked: number;
  asked: number;
  published: number;
  stopped: number;
  paused: number;
  skipped: number;
  errors: string[];
};

// A due draft is checked, passed through the permission gate, then published
// through a connected account, held for approval, or stopped with a reason.
// Without an app key or an active account, the draft waits for a person and
// is never marked published.
export async function runDueContent(
  db: Db,
  brandId: string,
  now = new Date(),
): Promise<DueResult> {
  const result: DueResult = { checked: 0, asked: 0, published: 0, stopped: 0, paused: 0, skipped: 0, errors: [] };

  const { data } = await db
    .from('content_items')
    .select('id, platform, kind, body, status, scheduled_for, draft_source, context_refs, draft_checks')
    .eq('brand_id', brandId)
    .not('scheduled_for', 'is', null)
    .lte('scheduled_for', now.toISOString())
    .order('scheduled_for', { ascending: true })
    .limit(20);

  const rows = (data ?? []) as ScheduledContent[];

  for (const content of rows) {
    result.checked += 1;

    if (content.status === 'published' || content.status === 'handoff') {
      result.skipped += 1;
      continue;
    }

    const platform = content.platform === 'x' ? 'x' : 'linkedin';

    if (content.status === 'approved') {
      if (content.kind === 'post' && platformReady(platform)) {
        const attempt = await publishApprovedContent(db, brandId, content.id, { trigger: 'user', now });
        if (attempt.ok) {
          result.published += 1;
          continue;
        }
        if (
          attempt.status === 'needs_reconnect' ||
          attempt.status === 'failed' ||
          attempt.status === 'rate_limited' ||
          attempt.status === 'blocked'
        ) {
          await db.from('content_items').update({ scheduled_for: null }).eq('id', content.id).eq('brand_id', brandId);
          result.stopped += 1;
          continue;
        }
      }
      await notify(db, brandId, {
        kind: 'approval',
        title: 'An approved draft is due',
        body: 'Connect an account to publish, or copy the text to the platform and mark it as handed off.',
        dedupeKey: `due_ready:${content.id}`,
      });
      result.skipped += 1;
      continue;
    }
    const refs = ((content.context_refs ?? []) as DraftRef[]).filter(
      (ref) => ref && (ref.type === 'memory' || ref.type === 'claim') && typeof ref.id === 'string',
    );
    const previousBodies = (await loadRecentBodies(db, brandId)).filter((body) => body !== content.body);
    const checks = await verifyDraftSources(db, brandId, {
      body: content.body,
      platform,
      refs,
      draftSource: content.draft_source,
      previousBodies,
    });
    await db.from('content_items').update({ draft_checks: checks }).eq('id', content.id).eq('brand_id', brandId);

    const failed = checks.filter((check) => !check.ok);
    if (failed.length > 0) {
      await db.from('content_items').update({ scheduled_for: null }).eq('id', content.id).eq('brand_id', brandId);
      await db.from('agent_activity').insert({
        brand_id: brandId,
        kind: 'stop',
        summary: `A scheduled draft was held: ${failed[0].detail}`,
        ref_id: content.id,
      });
      await writeAudit({
        brand_id: brandId,
        actor: 'agent',
        action: 'action_stopped',
        target: content.id,
        metadata: { rule: 'checks_failed', failed: failed.map((check) => check.id) },
      });
      await notify(db, brandId, {
        kind: 'failure',
        title: 'A scheduled draft was held',
        body: failed[0].detail,
        dedupeKey: `due_blocked:${content.id}`,
      });
      result.stopped += 1;
      continue;
    }

    const action = content.kind === 'message' ? 'send_message' : content.kind === 'reply' ? 'comment' : 'publish_post';
    const gate = await evaluateGate(db, brandId, { action, platform, target: content.id, now });

    if (gate.decision === 'paused') {
      result.paused += 1;
      continue;
    }

    if (gate.decision === 'off' || gate.decision === 'stopped_limit') {
      await db.from('content_items').update({ scheduled_for: null }).eq('id', content.id).eq('brand_id', brandId);
      await db.from('agent_activity').insert({
        brand_id: brandId,
        kind: 'stop',
        summary: `A scheduled draft stopped by ${gate.rule}: ${gate.reason}`,
        ref_id: content.id,
      });
      await writeAudit({
        brand_id: brandId,
        actor: 'agent',
        action: 'action_stopped',
        target: content.id,
        metadata: { action, rule: gate.rule, reason: gate.reason },
      });
      await notify(db, brandId, {
        kind: 'failure',
        title: 'A scheduled draft stopped',
        body: gate.reason,
        dedupeKey: `stopped:${content.id}:${gate.rule}`,
      });
      result.stopped += 1;
      continue;
    }

    if (gate.decision === 'auto') {
      if (content.kind === 'post' && platformReady(platform)) {
        const attempt = await publishApprovedContent(db, brandId, content.id, { trigger: 'agent', now });
        if (attempt.ok) {
          result.published += 1;
          continue;
        }
        if (attempt.status !== 'no_account' && attempt.status !== 'not_configured') {
          await db.from('content_items').update({ scheduled_for: null }).eq('id', content.id).eq('brand_id', brandId);
          result.stopped += 1;
          continue;
        }
      }
      await db.from('content_items').update({ scheduled_for: null }).eq('id', content.id).eq('brand_id', brandId);
      await writeAudit({
        brand_id: brandId,
        actor: 'agent',
        action: 'action_stopped',
        target: content.id,
        metadata: { action, rule: 'publish_not_connected' },
      });
      await notify(db, brandId, {
        kind: 'failure',
        title: 'Automatic publishing is not connected',
        body: 'Connect an X or LinkedIn account and set its app keys, or copy the draft to the platform and mark it handed off.',
        dedupeKey: `no_api:${content.id}`,
      });
      result.stopped += 1;
      continue;
    }

    // ask: one request per draft, then stop.
    if (await pendingApprovalFor(db, brandId, content.id)) {
      result.skipped += 1;
      continue;
    }

    const { error } = await db.from('approval_requests').insert({
      brand_id: brandId,
      action,
      platform,
      payload: { contentId: content.id, body: content.body, due: true },
      risk: 'low',
      status: 'pending',
    });
    if (error) {
      result.errors.push(error.message);
      continue;
    }

    await db.from('content_items').update({ status: 'in_review' }).eq('id', content.id).eq('brand_id', brandId);
    await writeAudit({
      brand_id: brandId,
      action: 'approval_requested',
      target: content.id,
      metadata: { platform, due: true, rule: gate.rule },
    });
    await notify(db, brandId, {
      kind: 'approval',
      title: 'A scheduled draft is waiting for approval',
      body: 'Open the draft to approve or reject it.',
      dedupeKey: `approval:${content.id}`,
    });
    result.asked += 1;
  }

  return result;
}
