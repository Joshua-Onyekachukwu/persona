'use server';

import { writeAudit } from '@/lib/agent/audit';
import {
  disconnectAccount,
  saveAccountToken,
  setAccountPaused,
} from '@/lib/integrations/token-vault';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type AccountState = { error?: string; message?: string };

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/accounts`;
}

const connectInput = z.object({
  brandId: z.string().uuid(),
  platform: z.enum(['x', 'linkedin']),
  handle: z.string().trim().min(1, 'Add the handle.').max(80),
  token: z.string().trim().min(8, 'Paste the access token.').max(4000),
  scopes: z.string().trim().max(300).optional(),
});

export async function connectAccount(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = connectInput.safeParse({
    brandId: text(formData, 'brandId'),
    platform: text(formData, 'platform') || 'linkedin',
    handle: text(formData, 'handle'),
    token: text(formData, 'token'),
    scopes: text(formData, 'scopes'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const result = await saveAccountToken(supabase as unknown as Db, parsed.data.brandId, {
    platform: parsed.data.platform,
    handle: parsed.data.handle,
    token: parsed.data.token,
    scopes: (parsed.data.scopes ?? '')
      .split(',')
      .map((scope) => scope.trim())
      .filter(Boolean),
  });
  if (result.error) {
    return { error: result.error };
  }

  await writeAudit({
    brand_id: parsed.data.brandId,
    action: 'account_connected',
    target: result.account?.id ?? null,
    metadata: { platform: parsed.data.platform, handle: parsed.data.handle },
  });

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Account saved. The token is encrypted and never shown again.' };
}

const accountInput = z.object({
  brandId: z.string().uuid(),
  accountId: z.string().uuid(),
});

export async function pauseAccount(formData: FormData): Promise<void> {
  const parsed = accountInput.safeParse({
    brandId: text(formData, 'brandId'),
    accountId: text(formData, 'accountId'),
  });
  if (!parsed.success) {
    return;
  }

  const paused = text(formData, 'paused') === 'true';
  const supabase = await createClient();
  await setAccountPaused(supabase as unknown as Db, parsed.data.brandId, parsed.data.accountId, paused);
  await writeAudit({
    brand_id: parsed.data.brandId,
    action: paused ? 'account_paused' : 'account_resumed',
    target: parsed.data.accountId,
  });
  revalidatePath(path(parsed.data.brandId));
}

export async function removeAccount(formData: FormData): Promise<void> {
  const parsed = accountInput.safeParse({
    brandId: text(formData, 'brandId'),
    accountId: text(formData, 'accountId'),
  });
  if (!parsed.success) {
    return;
  }

  const supabase = await createClient();
  await disconnectAccount(supabase as unknown as Db, parsed.data.brandId, parsed.data.accountId);
  await writeAudit({
    brand_id: parsed.data.brandId,
    action: 'account_disconnected',
    target: parsed.data.accountId,
  });
  revalidatePath(path(parsed.data.brandId));
}
