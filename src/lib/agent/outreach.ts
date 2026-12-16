import { buildBrandContext } from '@/lib/agent/context';
import { checkDraft } from '@/lib/agent/draft';
import { notify } from '@/lib/agent/notifications';
import { writeAudit } from '@/lib/agent/audit';
import type { Db } from '@/lib/supabase/db';

// An outreach message is a draft that waits for a person. It is never sent by
// the agent in v1: the message API is closed on both platforms.
export async function createOutreachDraft(
  db: Db,
  brandId: string,
  input: { personId?: string | null; platform: 'x' | 'linkedin'; body: string },
): Promise<{ contentId?: string; error?: string; message?: string }> {
  const body = input.body.trim();
  if (body.length < 8) {
    return { error: 'Write at least 8 characters.' };
  }
  if (body.length > 3000) {
    return { error: 'Keep the message under 3000 characters.' };
  }

  let personId: string | null = null;
  if (input.personId) {
    const { data: person } = await db
      .from('people')
      .select('id')
      .eq('id', input.personId)
      .eq('brand_id', brandId)
      .maybeSingle();
    if (!person) {
      return { error: 'Person not found for this brand.' };
    }
    personId = input.personId;
  }

  const context = await buildBrandContext(db, brandId, 'draft');
  const checks = context
    ? checkDraft({
        body,
        platform: input.platform,
        refs: [],
        context,
        previousBodies: [],
        requireCitations: false,
      })
    : [];
  const failed = checks.filter((check) => !check.ok);

  const { data: content, error } = await db
    .from('content_items')
    .insert({
      brand_id: brandId,
      platform: input.platform,
      kind: 'message',
      body,
      status: failed.length > 0 ? 'draft' : 'in_review',
      draft_source: 'person',
      context_refs: [],
      draft_checks: checks,
      person_id: personId,
    })
    .select('id')
    .single();
  if (error || !content) {
    return { error: error?.message ?? 'Could not save the message.' };
  }

  if (failed.length > 0) {
    return {
      contentId: content.id as string,
      error: `The message was saved as a draft. Fix this check before approval: ${failed[0].detail}`,
    };
  }

  const { error: requestError } = await db.from('approval_requests').insert({
    brand_id: brandId,
    action: 'send_message',
    platform: input.platform,
    payload: { contentId: content.id, body, personId },
    risk: 'medium',
    status: 'pending',
  });
  if (requestError) {
    return { contentId: content.id as string, error: requestError.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'approval_requested',
    target: content.id as string,
    metadata: { platform: input.platform, kind: 'message', personId },
  });
  await notify(db, brandId, {
    kind: 'approval',
    title: 'An outreach message is waiting for approval',
    body: 'Open the draft to approve or reject it. Persona does not send messages.',
    dedupeKey: `approval:${content.id}`,
  });

  return {
    contentId: content.id as string,
    message: 'The message waits for your approval. Persona does not send it; you copy it to the platform.',
  };
}
