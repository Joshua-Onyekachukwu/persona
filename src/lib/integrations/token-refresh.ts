import { writeAudit } from '@/lib/agent/audit';
import { linkedinRefreshToken } from '@/lib/integrations/linkedin';
import { platformLabel, type ProviderRequestOptions } from '@/lib/integrations/oauth';
import { markNeedsReconnect, readAccountAuth, updateAccountTokens } from '@/lib/integrations/token-vault';
import { xRefreshToken } from '@/lib/integrations/x';
import type { Db } from '@/lib/supabase/db';

// Refresh one hour before expiry when a job runs, and at publish time when the
// token is inside the five-minute window. A rejected refresh clears the token
// and sets needs_reconnect; a network failure leaves the row alone.

const REFRESH_WINDOW_MS = 5 * 60 * 1000;
const SCHEDULED_WINDOW_MS = 60 * 60 * 1000;

export type FreshToken = {
  token?: string;
  accountId?: string;
  handle?: string;
  externalId?: string | null;
  refreshed?: boolean;
  error?: string;
  needsReconnect?: boolean;
};

export async function refreshAccount(
  db: Db,
  brandId: string,
  accountId: string,
  options: { now?: Date; http?: ProviderRequestOptions } = {},
): Promise<FreshToken> {
  const loaded = await readAccountAuth(db, brandId, accountId);
  if (!loaded.auth) {
    return { error: loaded.error ?? 'Account not found.', needsReconnect: false };
  }
  const auth = loaded.auth;
  const label = platformLabel(auth.platform);

  if (!auth.refreshToken) {
    await markNeedsReconnect(db, brandId, accountId, `${label} token expired and no refresh token is stored.`);
    return { error: 'The account needs a reconnect.', needsReconnect: true };
  }

  const result =
    auth.platform === 'x'
      ? await xRefreshToken(auth.refreshToken, options.http)
      : await linkedinRefreshToken(auth.refreshToken, options.http);

  if (!result.tokens) {
    const rejected = result.status === 400 || result.status === 401 || result.status === 403;
    if (rejected) {
      await markNeedsReconnect(db, brandId, accountId, `${label} rejected the token refresh.`);
      return { error: 'The account needs a reconnect.', needsReconnect: true };
    }
    return { error: result.error ?? 'The token refresh failed.', needsReconnect: false };
  }

  const saved = await updateAccountTokens(db, brandId, accountId, {
    token: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken ?? undefined,
    expiresAt: result.tokens.expiresAt,
  });
  if (saved.error) {
    return { error: saved.error, needsReconnect: false };
  }

  await writeAudit({
    brand_id: brandId,
    actor: 'agent',
    action: 'account_token_refreshed',
    target: accountId,
    metadata: { platform: auth.platform, rotated: Boolean(result.tokens.refreshToken) },
  });

  return {
    token: result.tokens.accessToken,
    accountId,
    handle: auth.handle ?? '',
    externalId: auth.externalId,
    refreshed: true,
  };
}

// Returns a usable access token. When the token is valid for more than five
// minutes, no network call is made.
export async function ensureFreshToken(
  db: Db,
  brandId: string,
  accountId: string,
  options: { now?: Date; http?: ProviderRequestOptions } = {},
): Promise<FreshToken> {
  const now = options.now ?? new Date();
  const loaded = await readAccountAuth(db, brandId, accountId);
  if (!loaded.auth) {
    return { error: loaded.error ?? 'Account not found.', needsReconnect: false };
  }
  const auth = loaded.auth;
  const expires = auth.expiresAt ? new Date(auth.expiresAt).getTime() : null;
  const valid = expires === null || expires > now.getTime() + REFRESH_WINDOW_MS;

  if (auth.accessToken && valid) {
    return {
      token: auth.accessToken,
      accountId,
      handle: auth.handle ?? '',
      externalId: auth.externalId,
    };
  }
  if (auth.paused) {
    return { error: 'The account is paused.', needsReconnect: false };
  }
  if (!auth.refreshToken && auth.accessToken && (expires === null || expires > now.getTime())) {
    return {
      token: auth.accessToken,
      accountId,
      handle: auth.handle ?? '',
      externalId: auth.externalId,
    };
  }
  return refreshAccount(db, brandId, accountId, { now, http: options.http });
}

// Called by the hourly schedule before due content runs. Refreshes every active
// account whose token expires within the next hour.
export async function refreshExpiringTokens(
  db: Db,
  brandId: string,
  options: { now?: Date; http?: ProviderRequestOptions } = {},
): Promise<{ refreshed: number; failed: number; errors: string[] }> {
  const now = options.now ?? new Date();
  const until = new Date(now.getTime() + SCHEDULED_WINDOW_MS).toISOString();
  const { data } = await db
    .from('connected_accounts')
    .select('id')
    .eq('brand_id', brandId)
    .eq('status', 'active')
    .not('refresh_ciphertext', 'is', null)
    .not('expires_at', 'is', null)
    .lte('expires_at', until);

  const result = { refreshed: 0, failed: 0, errors: [] as string[] };
  for (const row of (data ?? []) as { id: string }[]) {
    const fresh = await refreshAccount(db, brandId, row.id, { now, http: options.http });
    if (fresh.refreshed) {
      result.refreshed += 1;
    } else {
      result.failed += 1;
      result.errors.push(fresh.error ?? 'Refresh failed.');
    }
  }
  return result;
}
