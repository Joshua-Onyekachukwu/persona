'use server';

import {
  actionNames,
  setBrandPaused,
  setMode,
  setPermission,
  type ActionName,
  type AutonomyMode,
  type PermissionValue,
} from '@/lib/agent/autonomy';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type AutonomyState = { error?: string; message?: string };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/autonomy`;
}

const modeInput = z.object({
  brandId: z.string().uuid(),
  mode: z.enum(['review', 'supervised', 'autonomous']),
});

export async function saveMode(_prev: AutonomyState, formData: FormData): Promise<AutonomyState> {
  const parsed = modeInput.safeParse({ brandId: text(formData, 'brandId'), mode: text(formData, 'mode') });
  if (!parsed.success) {
    return { error: 'Choose a valid mode.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const result = await setMode(
    supabase as unknown as Db,
    parsed.data.brandId,
    parsed.data.mode as AutonomyMode,
    user?.id ?? null,
  );
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: `Mode saved as ${parsed.data.mode}. Every action now uses that mode's defaults.` };
}

const permissionInput = z.object({
  brandId: z.string().uuid(),
  action: z.enum(actionNames),
  value: z.enum(['auto', 'ask', 'off']),
  daily: z.string().optional(),
  weekly: z.string().optional(),
});

export async function savePermission(_prev: AutonomyState, formData: FormData): Promise<AutonomyState> {
  const parsed = permissionInput.safeParse({
    brandId: text(formData, 'brandId'),
    action: text(formData, 'action'),
    value: text(formData, 'value'),
    daily: text(formData, 'daily'),
    weekly: text(formData, 'weekly'),
  });
  if (!parsed.success) {
    return { error: 'Choose a valid action and value.' };
  }

  const limits: { daily?: number; weekly?: number } = {};
  for (const key of ['daily', 'weekly'] as const) {
    const raw = parsed.data[key];
    if (raw === undefined || raw === '') {
      continue;
    }
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 1000) {
      return { error: 'Limits must be whole numbers between 0 and 1000.' };
    }
    limits[key] = value;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const result = await setPermission(
    supabase as unknown as Db,
    parsed.data.brandId,
    parsed.data.action as ActionName,
    parsed.data.value as PermissionValue,
    { limits, changedBy: user?.id ?? null },
  );
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Permission saved. The next task reads it at once.' };
}

const pauseInput = z.object({
  brandId: z.string().uuid(),
  paused: z.enum(['true', 'false']),
});

export async function savePaused(formData: FormData): Promise<void> {
  const parsed = pauseInput.safeParse({
    brandId: text(formData, 'brandId'),
    paused: text(formData, 'paused'),
  });
  if (!parsed.success) {
    return;
  }

  const supabase = await createClient();
  await setBrandPaused(supabase as unknown as Db, parsed.data.brandId, parsed.data.paused === 'true');
  revalidatePath(path(parsed.data.brandId));
  revalidatePath(`/dashboard/brands/${parsed.data.brandId}`);
}
