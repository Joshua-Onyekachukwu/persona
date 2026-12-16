'use server';

import { markAllRead } from '@/lib/agent/notifications';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type FormState = { error?: string; message?: string };

const summaryInput = z.object({
  brandId: z.string().uuid(),
  summary: z.string().trim().max(2000).optional(),
  voiceNotes: z.string().trim().max(2000).optional(),
});

const sourceInput = z
  .object({
    brandId: z.string().uuid(),
    kind: z.enum(['url', 'text']),
    url: z.string().url('Enter a full URL, including https://').optional().or(z.literal('')),
    title: z.string().trim().max(160).optional(),
    rawText: z.string().trim().max(20000).optional(),
  })
  .refine((value) => (value.kind === 'url' ? Boolean(value.url) : Boolean(value.rawText)), {
    message: 'Add a URL or paste the text.',
  });

const claimInput = z.object({
  brandId: z.string().uuid(),
  claim: z.string().trim().min(8, 'Use at least 8 characters.').max(500),
  category: z.enum(['role', 'project', 'win', 'skill', 'writing', 'other']),
  sourceId: z.string().uuid('Choose a source.'),
});

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = summaryInput.safeParse({
    brandId: text(formData, 'brandId'),
    summary: text(formData, 'summary'),
    voiceNotes: text(formData, 'voiceNotes'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('professional_profiles').upsert(
    {
      brand_id: parsed.data.brandId,
      summary: parsed.data.summary || null,
      voice_notes: parsed.data.voiceNotes || null,
    },
    { onConflict: 'brand_id' },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/profile`);
  return { message: 'Profile saved.' };
}

export async function addSource(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = sourceInput.safeParse({
    brandId: text(formData, 'brandId'),
    kind: text(formData, 'kind') || 'url',
    url: text(formData, 'url'),
    title: text(formData, 'title'),
    rawText: text(formData, 'rawText'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('profile_sources').insert({
    brand_id: parsed.data.brandId,
    kind: parsed.data.kind,
    url: parsed.data.kind === 'url' ? parsed.data.url : null,
    title: parsed.data.title || null,
    raw_text: parsed.data.kind === 'text' ? parsed.data.rawText : null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/profile`);
  return { message: 'Source added.' };
}

export async function addClaim(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = claimInput.safeParse({
    brandId: text(formData, 'brandId'),
    claim: text(formData, 'claim'),
    category: text(formData, 'category') || 'other',
    sourceId: text(formData, 'sourceId'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('profile_claims').insert({
    brand_id: parsed.data.brandId,
    claim: parsed.data.claim,
    category: parsed.data.category,
    source_id: parsed.data.sourceId,
    status: 'proposed',
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/profile`);
  return { message: 'Claim added. Accept it when you are ready.' };
}

export async function markNoticesRead(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  if (!brandId) {
    return;
  }
  const supabase = await createClient();
  await markAllRead(supabase as unknown as Db, brandId);
  revalidatePath(`/dashboard/brands/${brandId}`);
}

export async function decideClaim(formData: FormData): Promise<void> {
  const claimId = text(formData, 'claimId');
  const brandId = text(formData, 'brandId');
  const decision = text(formData, 'decision');

  if (!claimId || !brandId || !['accepted', 'rejected'].includes(decision)) {
    return;
  }

  const supabase = await createClient();
  await supabase.from('profile_claims').update({ status: decision }).eq('id', claimId).eq('brand_id', brandId);
  revalidatePath(`/dashboard/brands/${brandId}/profile`);
}
