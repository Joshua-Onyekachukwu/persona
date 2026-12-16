'use server';

import { applyMonthlyCheck, buildDailyLine, buildMonthlyCheck, buildWeeklyReview } from '@/lib/agent/reports';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type ReportState = { error?: string; message?: string };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/reports`;
}

const brandInput = z.object({ brandId: z.string().uuid() });

export async function runDailyLine(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const parsed = brandInput.safeParse({ brandId: text(formData, 'brandId') });
  if (!parsed.success) {
    return { error: 'Brand is missing.' };
  }

  const supabase = await createClient();
  const result = await buildDailyLine(supabase as unknown as Db, parsed.data.brandId);
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Daily line built from today’s rows.' };
}

export async function runWeeklyReview(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const parsed = brandInput.safeParse({ brandId: text(formData, 'brandId') });
  if (!parsed.success) {
    return { error: 'Brand is missing.' };
  }

  const supabase = await createClient();
  const result = await buildWeeklyReview(supabase as unknown as Db, parsed.data.brandId);
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Weekly review built from this week’s rows.' };
}

export async function runMonthlyCheck(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const parsed = brandInput.safeParse({ brandId: text(formData, 'brandId') });
  if (!parsed.success) {
    return { error: 'Brand is missing.' };
  }

  const supabase = await createClient();
  const result = await buildMonthlyCheck(supabase as unknown as Db, parsed.data.brandId);
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Monthly check built. It recommends one change, or says keep going.' };
}

export async function acceptMonthlyCheck(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const reportId = text(formData, 'reportId');
  if (!brandId || !reportId) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await applyMonthlyCheck(supabase as unknown as Db, brandId, reportId, user?.id ?? null);
  revalidatePath(path(brandId));
  revalidatePath(`/dashboard/brands/${brandId}/strategy`);
}
