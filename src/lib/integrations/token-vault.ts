import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import type { Db } from '@/lib/supabase/db';

// Token vault (5.3) and reconnect flow (5.4).
// The key comes from CREDENTIAL_ENCRYPTION_KEY in the server env only. A token
// never lands in a table, a log or an error message in plain text.

export type AccountRow = {
  id: string;
  brand_id: string;
  platform: string;
  handle: string | null;
  status: 'active' | 'needs_reconnect' | 'revoked';
  paused: boolean;
  scopes: string[];
  expires_at: string | null;
  external_id?: string | null;
  last_error: string | null;
  last_checked_at: string | null;
};

export type AccountAuth = {
  id: string;
  platform: 'x' | 'linkedin';
  handle: string | null;
  status: string;
  paused: boolean;
  scopes: string[];
  expiresAt: string | null;
  externalId: string | null;
  accessToken: string | null;
  refreshToken: string | null;
};

type Sealed = { ciphertext: string; iv: string; tag: string };

function vaultKey(): Buffer | null {
  const raw = process.env.CREDENTIAL_ENCRYPTION_KEY?.trim();
  if (!raw) {
    return null;
  }
  // A 64-character hex key is used as is. A shorter value is stretched with
  // SHA-256, so a base64 or passphrase value still gives one 256-bit key.
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  return createHash('sha256').update(raw).digest();
}

export function sealToken(token: string): Sealed | { error: string } {
  const key = vaultKey();
  if (!key) {
    return { error: 'CREDENTIAL_ENCRYPTION_KEY is not set. The token was not stored.' };
  }
  if (!token) {
    return { error: 'The token is empty.' };
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function openToken(sealed: Sealed): string | { error: string } {
  const key = vaultKey();
  if (!key) {
    return { error: 'CREDENTIAL_ENCRYPTION_KEY is not set.' };
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(sealed.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(sealed.tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(sealed.ciphertext, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return { error: 'The stored token could not be opened. Reconnect the account.' };
  }
}

// Stores an encrypted token for one brand and platform. The plain token is
// never written to the row; only ciphertext, iv and tag are stored.
export async function saveAccountToken(
  db: Db,
  brandId: string,
  input: {
    platform: 'x' | 'linkedin';
    handle: string;
    token: string;
    refreshToken?: string | null;
    scopes?: string[];
    expiresAt?: string | null;
    externalId?: string | null;
  },
): Promise<{ account?: AccountRow; error?: string }> {
  const sealed = sealToken(input.token);
  if ('error' in sealed) {
    return { error: sealed.error };
  }

  const row: Record<string, unknown> = {
    brand_id: brandId,
    platform: input.platform,
    handle: input.handle,
    token_ciphertext: sealed.ciphertext,
    token_iv: sealed.iv,
    token_tag: sealed.tag,
    scopes: input.scopes ?? [],
    status: 'active',
    paused: false,
    last_error: null,
    expires_at: input.expiresAt ?? null,
  };

  if (input.refreshToken) {
    const refreshSealed = sealToken(input.refreshToken);
    if ('error' in refreshSealed) {
      return { error: refreshSealed.error };
    }
    row.refresh_ciphertext = refreshSealed.ciphertext;
    row.refresh_iv = refreshSealed.iv;
    row.refresh_tag = refreshSealed.tag;
  }
  if (input.externalId !== undefined) {
    row.external_id = input.externalId;
  }

  const { data, error } = await db
    .from('connected_accounts')
    .upsert(row, { onConflict: 'brand_id,platform,handle' })
    .select(
      'id, brand_id, platform, handle, status, paused, scopes, expires_at, external_id, last_error, last_checked_at',
    )
    .single();

  if (error || !data) {
    return { error: error?.message ?? 'Could not save the account.' };
  }
  return { account: data as AccountRow };
}

export async function readAccountToken(db: Db, brandId: string, accountId: string): Promise<{ token?: string; error?: string }> {
  const { data } = await db
    .from('connected_accounts')
    .select('id, brand_id, token_ciphertext, token_iv, token_tag, status')
    .eq('id', accountId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!data) {
    return { error: 'Account not found for this brand.' };
  }
  if (data.status !== 'active') {
    return { error: 'The account needs a reconnect.' };
  }
  if (!data.token_ciphertext || !data.token_iv || !data.token_tag) {
    return { error: 'No token is stored for this account.' };
  }

  const opened = openToken({
    ciphertext: data.token_ciphertext as string,
    iv: data.token_iv as string,
    tag: data.token_tag as string,
  });
  if (typeof opened !== 'string') {
    return opened;
  }
  return { token: opened };
}

// Opens the access and refresh tokens for one server-side caller. The caller
// must already have checked the brand gate.
export async function readAccountAuth(
  db: Db,
  brandId: string,
  accountId: string,
): Promise<{ auth?: AccountAuth; error?: string }> {
  const { data } = await db
    .from('connected_accounts')
    .select(
      'id, platform, handle, status, paused, scopes, expires_at, external_id, token_ciphertext, token_iv, token_tag, refresh_ciphertext, refresh_iv, refresh_tag',
    )
    .eq('id', accountId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!data) {
    return { error: 'Account not found for this brand.' };
  }
  if (data.status !== 'active') {
    return { error: 'The account needs a reconnect.' };
  }
  if (data.platform !== 'x' && data.platform !== 'linkedin') {
    return { error: 'This account platform is not supported.' };
  }

  let accessToken: string | null = null;
  let refreshToken: string | null = null;

  if (data.token_ciphertext && data.token_iv && data.token_tag) {
    const opened = openToken({
      ciphertext: data.token_ciphertext as string,
      iv: data.token_iv as string,
      tag: data.token_tag as string,
    });
    if (typeof opened !== 'string') {
      return { error: opened.error };
    }
    accessToken = opened;
  }
  if (data.refresh_ciphertext && data.refresh_iv && data.refresh_tag) {
    const opened = openToken({
      ciphertext: data.refresh_ciphertext as string,
      iv: data.refresh_iv as string,
      tag: data.refresh_tag as string,
    });
    if (typeof opened !== 'string') {
      return { error: opened.error };
    }
    refreshToken = opened;
  }
  if (!accessToken && !refreshToken) {
    return { error: 'No token is stored for this account.' };
  }

  return {
    auth: {
      id: data.id as string,
      platform: data.platform,
      handle: (data.handle as string | null) ?? null,
      status: data.status as string,
      paused: Boolean(data.paused),
      scopes: (data.scopes as string[] | undefined) ?? [],
      expiresAt: (data.expires_at as string | null) ?? null,
      externalId: (data.external_id as string | null) ?? null,
      accessToken,
      refreshToken,
    },
  };
}

// Replaces the access token after a refresh and rotates the refresh token when
// the platform sends a new one. A missing refresh token keeps the old row.
export async function updateAccountTokens(
  db: Db,
  brandId: string,
  accountId: string,
  input: { token: string; refreshToken?: string; expiresAt?: string | null },
): Promise<{ error?: string }> {
  const sealed = sealToken(input.token);
  if ('error' in sealed) {
    return { error: sealed.error };
  }
  const patch: Record<string, unknown> = {
    token_ciphertext: sealed.ciphertext,
    token_iv: sealed.iv,
    token_tag: sealed.tag,
    expires_at: input.expiresAt ?? null,
    last_error: null,
    last_checked_at: new Date().toISOString(),
  };
  if (input.refreshToken) {
    const refreshSealed = sealToken(input.refreshToken);
    if ('error' in refreshSealed) {
      return { error: refreshSealed.error };
    }
    patch.refresh_ciphertext = refreshSealed.ciphertext;
    patch.refresh_iv = refreshSealed.iv;
    patch.refresh_tag = refreshSealed.tag;
  }
  const { error } = await db
    .from('connected_accounts')
    .update(patch)
    .eq('id', accountId)
    .eq('brand_id', brandId);
  return error ? { error: error.message } : {};
}

// A dead token or a 401/403 pauses the account and asks the person to
// reconnect. The old token is removed at the same time.
export async function markNeedsReconnect(
  db: Db,
  brandId: string,
  accountId: string,
  reason: string,
): Promise<{ error?: string }> {
  const { error } = await db
    .from('connected_accounts')
    .update({
      status: 'needs_reconnect',
      token_ciphertext: null,
      token_iv: null,
      token_tag: null,
      refresh_ciphertext: null,
      refresh_iv: null,
      refresh_tag: null,
      last_error: reason.slice(0, 300),
      last_checked_at: new Date().toISOString(),
    })
    .eq('id', accountId)
    .eq('brand_id', brandId);

  if (error) {
    return { error: error.message };
  }

  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'account',
    summary: `Account needs a reconnect: ${reason.slice(0, 120)}`,
    ref_id: accountId,
  });
  await db.from('notifications').upsert(
    {
      brand_id: brandId,
      kind: 'failure',
      title: 'Connected account needs a reconnect',
      body: reason.slice(0, 300),
      dedupe_key: `reconnect:${accountId}`,
    },
    { onConflict: 'brand_id,dedupe_key', ignoreDuplicates: true },
  );
  return {};
}

export async function markAccountChecked(db: Db, brandId: string, accountId: string): Promise<{ error?: string }> {
  const { error } = await db
    .from('connected_accounts')
    .update({ last_checked_at: new Date().toISOString(), last_error: null })
    .eq('id', accountId)
    .eq('brand_id', brandId);
  return error ? { error: error.message } : {};
}

export async function disconnectAccount(db: Db, brandId: string, accountId: string): Promise<{ error?: string }> {
  const { error } = await db
    .from('connected_accounts')
    .update({
      status: 'revoked',
      token_ciphertext: null,
      token_iv: null,
      token_tag: null,
      refresh_ciphertext: null,
      refresh_iv: null,
      refresh_tag: null,
      paused: true,
    })
    .eq('id', accountId)
    .eq('brand_id', brandId);
  return error ? { error: error.message } : {};
}

export async function setAccountPaused(
  db: Db,
  brandId: string,
  accountId: string,
  paused: boolean,
): Promise<{ error?: string }> {
  const { error } = await db
    .from('connected_accounts')
    .update({ paused })
    .eq('id', accountId)
    .eq('brand_id', brandId);
  return error ? { error: error.message } : {};
}

export async function listAccounts(db: Db, brandId: string): Promise<AccountRow[]> {
  const { data } = await db
    .from('connected_accounts')
    .select(
      'id, brand_id, platform, handle, status, paused, scopes, expires_at, external_id, last_error, last_checked_at',
    )
    .eq('brand_id', brandId)
    .order('created_at', { ascending: true });
  return (data ?? []) as AccountRow[];
}
