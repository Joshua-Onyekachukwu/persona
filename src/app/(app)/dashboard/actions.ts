'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export type BrandState = { error?: string };

const brandInput = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters.').max(60, 'Use 60 characters or fewer.'),
  kind: z.enum(['personal', 'company', 'community']),
});

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function createBrand(_prev: BrandState, formData: FormData): Promise<BrandState> {
  const parsed = brandInput.safeParse({
    name: formData.get('name'),
    kind: formData.get('kind') ?? 'personal',
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const base = slugify(parsed.data.name) || 'brand';
  const { data: existing } = await supabase.from('brands').select('slug').eq('owner_id', user.id);
  const taken = new Set((existing ?? []).map((row: { slug: string }) => row.slug));
  let slug = base;
  let counter = 2;
  while (taken.has(slug)) {
    slug = `${base}-${counter}`;
    counter += 1;
  }

  const { error } = await supabase.from('brands').insert({
    owner_id: user.id,
    name: parsed.data.name,
    slug,
    kind: parsed.data.kind,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard');
  return {};
}
