'use server';

import { applyInstruction } from '@/lib/agent/chat';
import { checkRateLimit } from '@/lib/agent/rate-limit';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type ChatState = { error?: string; message?: string };

const input = z.object({
  brandId: z.string().uuid(),
  instruction: z.string().trim().min(3, 'Write the instruction first.').max(500),
});

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export async function sendInstruction(_prev: ChatState, formData: FormData): Promise<ChatState> {
  const parsed = input.safeParse({
    brandId: text(formData, 'brandId'),
    instruction: text(formData, 'instruction'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the message.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const limit = await checkRateLimit(supabase, parsed.data.brandId, 'chat', { userId: user?.id ?? null });
  if (!limit.allowed) {
    return { error: limit.error ?? 'Too many messages in a short time.' };
  }

  const result = await applyInstruction(supabase as unknown as Db, parsed.data.brandId, parsed.data.instruction);
  revalidatePath(`/dashboard/brands/${parsed.data.brandId}/chat`);

  // A change is shown in the thread. An answer with no change needs a line here.
  return result.changed ? {} : { message: result.reply };
}
