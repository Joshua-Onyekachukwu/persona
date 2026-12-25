import {
  normalizeTokenPayload,
  readRateLimitReset,
  safeProviderMessage,
  type ProviderRequestOptions,
  type TokenSet,
} from '@/lib/integrations/oauth';

// LinkedIn OAuth 2.0 (OpenID Connect sign-in + Share on LinkedIn) and the
// member post endpoint. Member posts only; company pages need a separate
// product. Tokens are returned to the caller only and never logged.

export const LINKEDIN_SCOPES = ['openid', 'profile', 'w_member_social'];
export const LINKEDIN_AUTHORIZE_URL = 'https://www.linkedin.com/oauth/v2/authorization';
export const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
export const LINKEDIN_API_BASE = 'https://api.linkedin.com';
export const LINKEDIN_DEFAULT_VERSION = '202506';

export type LinkedInCredentials = { clientId: string; clientSecret: string };

export function linkedinCredentials(): LinkedInCredentials | null {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

export function linkedinConfigured(): boolean {
  return Boolean(linkedinCredentials());
}

export function linkedinApiVersion(): string {
  return process.env.LINKEDIN_API_VERSION?.trim() || LINKEDIN_DEFAULT_VERSION;
}

export function linkedinAuthorizeUrl(
  input: { clientId: string; redirectUri: string; state: string },
  options: ProviderRequestOptions = {},
): string {
  const url = new URL(options.authorizeUrl ?? LINKEDIN_AUTHORIZE_URL);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('scope', LINKEDIN_SCOPES.join(' '));
  url.searchParams.set('state', input.state);
  return url.toString();
}

type TokenReply = { tokens?: TokenSet; error?: string; status?: number };

async function linkedinTokenRequest(body: URLSearchParams, options: ProviderRequestOptions = {}): Promise<TokenReply> {
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(options.tokenUrl ?? LINKEDIN_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      return { error: safeProviderMessage(payload, response.status), status: response.status };
    }
    const tokens = normalizeTokenPayload(payload, LINKEDIN_SCOPES);
    if (!tokens) {
      return { error: 'LinkedIn returned an unexpected token response.', status: 502 };
    }
    return { tokens };
  } catch {
    return { error: 'LinkedIn did not answer the token request.' };
  }
}

export async function linkedinExchangeCode(
  input: { code: string; redirectUri: string },
  options: ProviderRequestOptions = {},
): Promise<TokenReply> {
  const creds = linkedinCredentials();
  if (!creds) {
    return { error: 'LinkedIn credentials are not set on the server.' };
  }
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirectUri,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });
  return linkedinTokenRequest(body, options);
}

// Programmatic refresh needs the separate refresh-token product from
// LinkedIn. When the app does not have it, a 401 sends the person to reconnect.
export async function linkedinRefreshToken(
  refreshToken: string,
  options: ProviderRequestOptions = {},
): Promise<TokenReply> {
  const creds = linkedinCredentials();
  if (!creds) {
    return { error: 'LinkedIn credentials are not set on the server.' };
  }
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });
  return linkedinTokenRequest(body, options);
}

function slugHandle(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function linkedinHandle(profile: { name?: string | null; preferredUsername?: string | null }, sub: string): string {
  const preferred = slugHandle(profile.preferredUsername ?? '');
  if (preferred) {
    return preferred;
  }
  const name = slugHandle(profile.name ?? '');
  if (name) {
    return name;
  }
  return `member-${sub.slice(-8)}`;
}

export async function linkedinUserInfo(
  accessToken: string,
  options: ProviderRequestOptions = {},
): Promise<{ user?: { id: string; handle: string; name: string | null }; error?: string; status?: number }> {
  const base = (options.apiBase ?? LINKEDIN_API_BASE).replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(`${base}/v2/userinfo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => null)) as {
      sub?: string;
      name?: string;
      preferred_username?: string;
    } | null;
    if (!response.ok) {
      return { error: safeProviderMessage(payload, response.status), status: response.status };
    }
    if (!payload?.sub) {
      return { error: 'LinkedIn did not return the member id.', status: 502 };
    }
    const sub = String(payload.sub);
    return {
      user: {
        id: sub,
        handle: linkedinHandle({ name: payload.name, preferredUsername: payload.preferred_username }, sub),
        name: payload.name ?? null,
      },
    };
  } catch {
    return { error: 'LinkedIn did not answer the profile request.' };
  }
}

export type ProviderPostResult = {
  posted?: { id: string; url: string | null };
  error?: string;
  status?: number;
  kind?: 'auth' | 'rate_limit' | 'failed';
  resetAt?: string | null;
};

export async function linkedinCreatePost(
  accessToken: string,
  input: { authorId: string; text: string },
  options: ProviderRequestOptions = {},
): Promise<ProviderPostResult> {
  const base = (options.apiBase ?? LINKEDIN_API_BASE).replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(`${base}/rest/posts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'LinkedIn-Version': linkedinApiVersion(),
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: `urn:li:person:${input.authorId}`,
        commentary: input.text,
        visibility: 'PUBLIC',
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      const kind = response.status === 401 || response.status === 403
        ? 'auth'
        : response.status === 429
          ? 'rate_limit'
          : 'failed';
      return {
        error: safeProviderMessage(payload, response.status),
        status: response.status,
        kind,
        resetAt: response.status === 429 ? readRateLimitReset(response.headers) : null,
      };
    }
    const urn = response.headers.get('x-restli-id');
    return {
      posted: {
        id: urn ?? '',
        url: urn ? `https://www.linkedin.com/feed/update/${urn}` : null,
      },
    };
  } catch {
    return { error: 'LinkedIn did not answer the post request. Check the account before a retry.', kind: 'failed' };
  }
}
