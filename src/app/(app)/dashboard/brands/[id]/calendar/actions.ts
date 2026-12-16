'use server';

import { runDueContent } from '@/lib/agent/calendar';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type CalendarState = { error?: string; message?: string };

const brandInput = z.object({ brandId: z.string().uuid() });

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export async function runDueNow(_prev: CalendarState, formData: FormData): Promise<CalendarState> {
  const parsed = brandInput.safeParse({ brandId: text(formData, 'brandId') });
  if (!parsed.success) {
    return { error: 'Brand is missing.' };
  }

  const supabase = await createClient();
  const result = await runDueContent(supabase as unknown as Db, parsed.data.brandId);
  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/calendar`);
  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/content`);

  if (result.errors.length > 0) {
    return { error: result.errors[0] };
  }
  return {
    message: `Checked ${result.checked} due draft${result.checked === 1 ? '' : 's'}: ${result.asked} asked for approval, ${result.stopped} stopped, ${result.paused} paused, ${result.skipped} skipped.`,
  };
}
