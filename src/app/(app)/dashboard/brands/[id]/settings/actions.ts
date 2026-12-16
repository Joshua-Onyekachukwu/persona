'use server';

import { auditDb } from '@/lib/agent/audit';
import { updateSettings } from '@/lib/agent/autonomy';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export type SettingsState = { error?: string; message?: string };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/settings`;
}

const settingsInput = z.object({
  brandId: z.string().uuid(),
  timezone: z.string().trim().min(1, 'Choose a timezone.').max(80),
  quietStart: z.coerce.number().int().min(0).max(23),
  quietEnd: z.coerce.number().int().min(0).max(23),
});

export async function saveSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = settingsInput.safeParse({
    brandId: text(formData, 'brandId'),
    timezone: text(formData, 'timezone'),
    quietStart: text(formData, 'quietStart') || 22,
    quietEnd: text(formData, 'quietEnd') || 7,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const result = await updateSettings(supabase as unknown as Db, parsed.data.brandId, {
    timezone: parsed.data.timezone,
    quietHours: formData.get('quietHours') === 'on',
    quietStart: parsed.data.quietStart,
    quietEnd: parsed.data.quietEnd,
    weeklyMail: formData.get('weeklyMail') === 'on',
  });
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Settings saved.' };
}

const deleteInput = z.object({
  brandId: z.string().uuid(),
  confirm: z.string().trim().min(1, 'Type DELETE to confirm.'),
});

// Deleting a brand removes its rows through the foreign keys. The audit row
// keeps no brand link, because the brand is gone.
export async function deleteBrand(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = deleteInput.safeParse({
    brandId: text(formData, 'brandId'),
    confirm: text(formData, 'confirm'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  if (parsed.data.confirm !== 'DELETE') {
    return { error: 'Type DELETE in capital letters to confirm.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase
    .from('brands')
    .select('id, name')
    .eq('id', parsed.data.brandId)
    .maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const { error } = await supabase.from('brands').delete().eq('id', parsed.data.brandId);
  if (error) {
    return { error: error.message };
  }

  const admin = auditDb();
  if (admin) {
    await admin.from('audit_logs').insert({
      actor: 'user',
      brand_id: null,
      action: 'brand_deleted',
      target: parsed.data.brandId,
      metadata: { name: brand.name },
    });
  }

  revalidatePath('/dashboard');
  redirect('/dashboard');
}
