'use server';

import { createOutreachDraft } from '@/lib/agent/outreach';
import { checkRateLimit } from '@/lib/agent/rate-limit';
import {
  findPeople,
  logTouch,
  opportunityStatuses,
  relationshipStages,
  runPillarWatch,
  saveOpportunity,
  savePersonStage,
  setOpportunityStatus,
} from '@/lib/agent/research';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type ResearchState = { error?: string; message?: string };

const input = z.object({
  brandId: z.string().uuid(),
  topic: z.string().trim().min(3, 'Use at least 3 characters.').max(160),
});

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export async function savePeople(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const parsed = input.safeParse({ brandId: text(formData, 'brandId'), topic: text(formData, 'topic') });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, parsed.data.brandId, 'people', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return { error: limit.error ?? 'Too many people searches in a short time.' };
  }

  const result = await findPeople(supabase as unknown as Db, parsed.data.brandId, parsed.data.topic);
  if (result.error) {
    return { error: result.error };
  }
  const ignoredLine =
    result.ignored > 0
      ? ` ${result.ignored} result${result.ignored === 1 ? '' : 's'} contained an instruction and ${result.ignored === 1 ? 'was' : 'were'} ignored.`
      : '';
  if (result.saved.length === 0) {
    return {
      message:
        result.skipped > 0
          ? `Every profile found is already on the shortlist.${ignoredLine}`
          : `No person profile was found for that topic. Try a wider topic.${ignoredLine}`,
    };
  }

  await supabase.from('agent_activity').insert({
    brand_id: parsed.data.brandId,
    kind: 'research',
    summary: `Saved ${result.saved.length} people for “${parsed.data.topic.trim()}”.`,
  });

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/research`);
  return { message: `Saved ${result.saved.length} people to the shortlist.${ignoredLine}` };
}

const stageInput = z.object({
  brandId: z.string().uuid(),
  personId: z.string().uuid(),
  stage: z.enum(relationshipStages),
  nextStep: z.string().trim().max(200).optional(),
});

export async function savePersonStageAction(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const parsed = stageInput.safeParse({
    brandId: text(formData, 'brandId'),
    personId: text(formData, 'personId'),
    stage: text(formData, 'stage'),
    nextStep: text(formData, 'nextStep'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const result = await savePersonStage(supabase as unknown as Db, parsed.data.brandId, parsed.data.personId, {
    stage: parsed.data.stage,
    nextStep: parsed.data.nextStep,
  });
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/research`);
  return { message: 'Stage and next step saved.' };
}

export async function watchPillars(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const parsed = input.safeParse({ brandId: text(formData, 'brandId'), topic: 'pillars' });
  if (!parsed.success) {
    return { error: 'Brand not found.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, parsed.data.brandId, 'research', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return { error: limit.error ?? 'Too many research runs in a short time.' };
  }

  const result = await runPillarWatch(supabase as unknown as Db, parsed.data.brandId, 5);
  if (result.error) {
    return { error: result.error };
  }

  if (result.searched > 0) {
    await supabase.from('agent_activity').insert({
      brand_id: parsed.data.brandId,
      kind: 'research',
      summary: `Checked ${result.searched} pillar${result.searched === 1 ? '' : 's'} today. ${result.cached} came from today’s cache.`,
    });
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/research`);
  if (result.searched === 0) {
    return { message: `All ${result.cached} pillar watch(es) are already from today. No new search was made.` };
  }
  return {
    message: `Checked ${result.searched} pillar${result.searched === 1 ? '' : 's'} today${result.cached ? `; ${result.cached} came from today’s cache` : ''}.`,
  };
}

export async function logTouchAction(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const brandId = text(formData, 'brandId');
  const personId = text(formData, 'personId');
  if (!brandId || !personId) {
    return { error: 'Person is missing.' };
  }

  const supabase = await createClient();
  const result = await logTouch(supabase as unknown as Db, brandId, personId);
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(`/dashboard/brands/${brandId}/research`);
  return { message: 'Touch logged. The follow-up clock starts again.' };
}

const opportunityInput = z.object({
  brandId: z.string().uuid(),
  title: z.string().trim().min(4, 'Use at least 4 characters.').max(160),
  sourceUrl: z.string().url('Use a full source link, including https://'),
  reason: z.string().trim().min(8, 'Write at least 8 characters on why it fits.').max(400),
  pillar: z.string().trim().max(80).optional(),
});

export async function saveOpportunityAction(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const parsed = opportunityInput.safeParse({
    brandId: text(formData, 'brandId'),
    title: text(formData, 'title'),
    sourceUrl: text(formData, 'sourceUrl'),
    reason: text(formData, 'reason'),
    pillar: text(formData, 'pillar'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const result = await saveOpportunity(supabase as unknown as Db, parsed.data.brandId, {
    title: parsed.data.title,
    sourceUrl: parsed.data.sourceUrl,
    reason: parsed.data.reason,
    pillar: parsed.data.pillar,
  });
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/opportunities`);
  return { message: 'Opportunity saved with its source and reason.' };
}

export async function setOpportunityStatusAction(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const opportunityId = text(formData, 'opportunityId');
  const status = text(formData, 'status');
  if (!brandId || !opportunityId || !opportunityStatuses.includes(status as (typeof opportunityStatuses)[number])) {
    return;
  }

  const supabase = await createClient();
  await setOpportunityStatus(
    supabase as unknown as Db,
    brandId,
    opportunityId,
    status as (typeof opportunityStatuses)[number],
  );
  revalidatePath(`/dashboard/brands/${brandId}/opportunities`);
}

const outreachInput = z.object({
  brandId: z.string().uuid(),
  personId: z.string().uuid().optional().or(z.literal('')),
  platform: z.enum(['x', 'linkedin']),
  body: z.string().trim().min(8, 'Write at least 8 characters.').max(3000),
});

export async function createOutreachAction(_prev: ResearchState, formData: FormData): Promise<ResearchState> {
  const parsed = outreachInput.safeParse({
    brandId: text(formData, 'brandId'),
    personId: text(formData, 'personId'),
    platform: text(formData, 'platform') || 'linkedin',
    body: text(formData, 'body'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the message.' };
  }

  const supabase = await createClient();
  const result = await createOutreachDraft(supabase as unknown as Db, parsed.data.brandId, {
    personId: parsed.data.personId || null,
    platform: parsed.data.platform,
    body: parsed.data.body,
  });

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/research`);
  if (result.error) {
    return { error: result.error };
  }
  return { message: result.message ?? 'The message waits for approval.' };
}
