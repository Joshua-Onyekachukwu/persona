import { evaluateGate, recordAutoAction } from '@/lib/agent/autonomy';
import { writeAudit } from '@/lib/agent/audit';
import { loadRecentBodies, verifyDraftSources, type DraftRef } from '@/lib/agent/draft';
import { notify } from '@/lib/agent/notifications';
import { linkedinConfigured, linkedinCreatePost, linkedinUserInfo } from '@/lib/integrations/linkedin';
import type { ProviderRequestOptions } from '@/lib/integrations/oauth';
import { ensureFreshToken } from '@/lib/integrations/token-refresh';
import { markNeedsReconnect } from '@/lib/integrations/token-vault';
import { xConfigured, xCreatePost } from '@/lib/integrations/x';
import type { Db } from '@/lib/supabase/db';

// Publish path for X and LinkedIn. It runs only after the permission gate and
// the draft checks pass. A person-triggered publish needs an approved draft;
// an agent-triggered publish needs the gate to say `auto`.

export type PublishStatus =
  | 'published'
  | 'already_published'
  | 'no_account'
  | 'not_configured'
  | 'needs_reconnect'
  | 'rate_limited'
  | 'blocked'
  | 'not_ready'
  | 'failed';

export type PublishResult = {
  ok: boolean;
  status: PublishStatus;
  url?: string | null;
  postId?: string | null;
  error?: string;
  rule?: string;
};

export type PublishOptions = {
  trigger?: 'user' | 'agent';
  now?: Date;
  http?: ProviderRequestOptions;
  actorId?: string | null;
};

type ContentRow = {
  id: string;
  brand_id: string;
  platform: string | null;
  kind: string;
  body: string;
  status: string;
  draft_source: string | null;
  context_refs: DraftRef[] | null;
  draft_checks: { ok?: boolean }[] | null;
  scheduled_for: string | null;
  plan_task_id: string | null;
  external_url: string | null;
};

export function platformReady(platform: string | null): boolean {
  if (platform === 'x') {
    return xConfigured();
  }
  if (platform === 'linkedin') {
    return linkedinConfigured();
  }
  return false;
}

async function recordStop(
  db: Db,
  brandId: string,
  contentId: string,
  rule: string,
  reason: string,
): Promise<void> {
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'stop',
    ref_id: contentId,
    summary: `Publishing stopped by ${rule}: ${reason}`.slice(0, 500),
  });
  await writeAudit({
    brand_id: brandId,
    actor: 'agent',
    action: 'action_stopped',
    target: contentId,
    metadata: { rule, reason: reason.slice(0, 300) },
  });
  await notify(db, brandId, {
    kind: 'failure',
    title: 'Publishing stopped',
    body: reason.slice(0, 300),
    dedupeKey: `publish_stop:${contentId}:${rule}`,
  });
}

export async function publishApprovedContent(
  db: Db,
  brandId: string,
  contentId: string,
  options: PublishOptions = {},
): Promise<PublishResult> {
  const trigger = options.trigger ?? 'user';
  const now = options.now ?? new Date();

  const { data } = await db
    .from('content_items')
    .select(
      'id, brand_id, platform, kind, body, status, draft_source, context_refs, draft_checks, scheduled_for, plan_task_id, external_url',
    )
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();
  const content = (data ?? null) as ContentRow | null;
  if (!content) {
    return { ok: false, status: 'blocked', error: 'Draft not found.' };
  }
  if (content.status === 'published') {
    return { ok: true, status: 'already_published', url: content.external_url };
  }

  const platform = content.platform;
  if (platform !== 'x' && platform !== 'linkedin') {
    return { ok: false, status: 'blocked', error: 'This draft has no X or LinkedIn platform.' };
  }
  const label = platform === 'x' ? 'X' : 'LinkedIn';

  if (content.kind !== 'post') {
    return {
      ok: false,
      status: 'blocked',
      error: 'Only a post can be sent through the API. Copy this text and hand it off.',
    };
  }
  if (trigger === 'user' && content.status !== 'approved') {
    return { ok: false, status: 'not_ready', error: 'Only an approved draft can be published.' };
  }
  if (trigger === 'agent' && content.status === 'handoff') {
    return { ok: false, status: 'blocked', error: 'This draft was handed off.' };
  }

  const limit = platform === 'x' ? 280 : 3000;
  if (content.body.length > limit) {
    const reason = `${label} allows ${limit} characters. This draft has ${content.body.length}.`;
    await recordStop(db, brandId, contentId, 'length_limit', reason);
    return { ok: false, status: 'blocked', error: reason };
  }

  // The same checks run again against the current rows. A cited row that
  // changed, or a new unsourced number, blocks the publish.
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
  await db.from('content_items').update({ draft_checks: checks }).eq('id', contentId).eq('brand_id', brandId);
  const failed = checks.filter((check) => !check.ok);
  if (failed.length > 0) {
    const reason = failed[0].detail;
    await recordStop(db, brandId, contentId, 'checks_failed', reason);
    return { ok: false, status: 'blocked', error: reason };
  }

  const gate = await evaluateGate(db, brandId, { action: 'publish_post', platform, target: contentId, now });
  if (gate.decision === 'paused' || gate.decision === 'off' || gate.decision === 'stopped_limit') {
    await recordStop(db, brandId, contentId, gate.rule, gate.reason);
    return { ok: false, status: 'blocked', error: gate.reason, rule: gate.rule };
  }
  if (trigger === 'agent' && gate.decision !== 'auto') {
    return { ok: false, status: 'blocked', error: gate.reason, rule: gate.rule };
  }

  if (!platformReady(platform)) {
    return {
      ok: false,
      status: 'not_configured',
      error: `The ${label} app keys are not set on the server yet.`,
    };
  }

  const { data: accountRows } = await db
    .from('connected_accounts')
    .select('id, handle, paused, status, updated_at')
    .eq('brand_id', brandId)
    .eq('platform', platform)
    .eq('status', 'active')
    .eq('paused', false)
    .order('updated_at', { ascending: false })
    .limit(2);
  const account = ((accountRows ?? []) as { id: string; handle: string | null }[])[0];
  if (!account) {
    return {
      ok: false,
      status: 'no_account',
      error: `No active ${label} account is connected. Connect one in Accounts.`,
    };
  }

  const fresh = await ensureFreshToken(db, brandId, account.id, { now, http: options.http });
  if (!fresh.token) {
    return {
      ok: false,
      status: fresh.needsReconnect ? 'needs_reconnect' : 'failed',
      error: fresh.error ?? 'The token could not be refreshed.',
    };
  }

  let posted: { id: string; url: string | null } | null = null;
  let failure: { kind: 'auth' | 'rate_limit' | 'failed'; error: string; status?: number } | null = null;

  if (platform === 'x') {
    const result = await xCreatePost(
      fresh.token,
      { text: content.body, handle: fresh.handle || account.handle || '' },
      options.http,
    );
    if (result.posted) {
      posted = result.posted;
    } else {
      failure = {
        kind: result.kind ?? 'failed',
        error: result.error ?? 'X refused the post.',
        status: result.status,
      };
    }
  } else {
    let authorId = fresh.externalId ?? null;
    if (!authorId) {
      const info = await linkedinUserInfo(fresh.token, options.http);
      if (!info.user) {
        failure = {
          kind: info.status === 401 || info.status === 403 ? 'auth' : 'failed',
          error: info.error ?? 'LinkedIn did not return the member id.',
          status: info.status,
        };
      } else {
        authorId = info.user.id;
      }
    }
    if (!failure && authorId) {
      const result = await linkedinCreatePost(fresh.token, { authorId, text: content.body }, options.http);
      if (result.posted) {
        posted = result.posted;
      } else {
        failure = {
          kind: result.kind ?? 'failed',
          error: result.error ?? 'LinkedIn refused the post.',
          status: result.status,
        };
      }
    }
  }

  if (failure) {
    if (failure.kind === 'auth') {
      await markNeedsReconnect(db, brandId, account.id, `${label} rejected the token (HTTP ${failure.status ?? 401}).`);
      return {
        ok: false,
        status: 'needs_reconnect',
        error: `The ${label} token was rejected. Reconnect the account.`,
      };
    }
    const rule = failure.kind === 'rate_limit' ? 'platform_rate_limit' : 'platform_error';
    await recordStop(db, brandId, contentId, rule, failure.error);
    return {
      ok: false,
      status: failure.kind === 'rate_limit' ? 'rate_limited' : 'failed',
      error: failure.error,
      rule,
    };
  }

  if (!posted) {
    return { ok: false, status: 'failed', error: `${label} did not answer.` };
  }

  const { error: updateError } = await db
    .from('content_items')
    .update({
      status: 'published',
      published_at: now.toISOString(),
      external_url: posted.url,
      scheduled_for: null,
    })
    .eq('id', contentId)
    .eq('brand_id', brandId);

  if (updateError) {
    await db.from('agent_activity').insert({
      brand_id: brandId,
      kind: 'publish',
      ref_id: contentId,
      summary: `Posted on ${label}, but the draft record could not be marked published: ${updateError.message.slice(0, 120)}`,
    });
    return {
      ok: false,
      status: 'failed',
      postId: posted.id,
      url: posted.url,
      error: 'The post went out, but the draft record could not be updated.',
    };
  }

  if (content.plan_task_id) {
    await db
      .from('plan_tasks')
      .update({ status: 'done' })
      .eq('id', content.plan_task_id)
      .eq('brand_id', brandId);
  }

  await writeAudit({
    brand_id: brandId,
    actor: trigger === 'agent' ? 'agent' : 'user',
    action: 'post_published',
    target: contentId,
    metadata: {
      platform,
      postId: posted.id,
      url: posted.url,
      trigger,
      rule: gate.rule,
      accountId: account.id,
      decidedBy: options.actorId ?? null,
    },
  });
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'publish',
    ref_id: contentId,
    summary: `Published a post on ${label}${posted.url ? `: ${posted.url}` : ''}.`,
  });
  await notify(db, brandId, {
    kind: 'info',
    title: `Published on ${label}`,
    body: posted.url ? `Open the post: ${posted.url}` : 'The post was published through the platform API.',
    dedupeKey: `published:${contentId}`,
  });

  if (trigger === 'agent' && gate.decision === 'auto') {
    await recordAutoAction(db, brandId, {
      action: 'publish_post',
      rule: gate.rule,
      platform,
      target: contentId,
      detail: 'Published automatically inside the saved permission and limits.',
    });
  }

  return { ok: true, status: 'published', url: posted.url, postId: posted.id, rule: gate.rule };
}
