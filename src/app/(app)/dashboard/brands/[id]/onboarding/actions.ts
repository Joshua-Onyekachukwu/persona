'use server';

import { fillProfileFromOnboarding, type BrandKind } from '@/lib/agent/onboarding';
import type { Db } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type OnboardingState = { error?: string; message?: string };

const answersInput = z.object({
  brandId: z.string().uuid(),
  about: z.string().trim().min(20, 'Write at least 20 characters about the brand.').max(4000),
  proof: z.string().trim().max(4000).optional(),
  audience: z.string().trim().max(1000).optional(),
  goal: z.string().trim().max(500).optional(),
  voice: z.string().trim().max(1000).optional(),
  boundaries: z.string().trim().max(2000).optional(),
  links: z.string().trim().max(1500).optional(),
});

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export async function fillOnboardingProfile(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const parsed = answersInput.safeParse({
    brandId: text(formData, 'brandId'),
    about: text(formData, 'about'),
    proof: text(formData, 'proof'),
    audience: text(formData, 'audience'),
    goal: text(formData, 'goal'),
    voice: text(formData, 'voice'),
    boundaries: text(formData, 'boundaries'),
    links: text(formData, 'links'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Sign in again to fill the profile.' };
  }

  const { data: brandData } = await supabase
    .from('brands')
    .select('id, name, kind')
    .eq('id', parsed.data.brandId)
    .maybeSingle();
  if (!brandData) {
    return { error: 'Brand not found.' };
  }

  const { brandId, ...answers } = parsed.data;
  const result = await fillProfileFromOnboarding(
    supabase as unknown as Db,
    brandId,
    { name: String(brandData.name), kind: brandData.kind as BrandKind },
    answers,
  );

  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(`/dashboard/brands/${brandId}/onboarding`);
  revalidatePath(`/dashboard/brands/${brandId}/profile`);
  revalidatePath(`/dashboard/brands/${brandId}`);

  const saved = ['Profile summary', ...(result.voiceNotes ? ['voice notes'] : [])];
  const added = [
    plural(result.claimsAdded ?? 0, 'proposed claim'),
    plural(result.memoriesAdded ?? 0, 'memory row'),
    ...(result.linksAdded ? [plural(result.linksAdded, 'link source')] : []),
  ];
  const lead =
    result.source === 'model'
      ? 'The model filled the profile.'
      : result.source === 'links'
        ? 'Persona filled the profile from your words and the links you gave.'
        : 'Persona filled the profile from your words.';
  const read =
    result.linksFetched && result.linksFetched > 0
      ? ` ${plural(result.linksFetched, 'link')} read.`
      : '';
  const notRead =
    result.linksNotRead && result.linksNotRead > 0
      ? ` ${plural(result.linksNotRead, 'link')} not read: ${(result.linkNotes ?? []).join(' ')}`
      : '';
  const note = result.note ? ` ${result.note}` : '';
  return {
    message: `${lead} ${saved.join(' and ')} saved; ${added.join(', ')} added.${read}${notRead}${note} Open Profile to accept the claims that are true.`,
  };
}
