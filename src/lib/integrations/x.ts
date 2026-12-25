import {
  normalizeTokenPayload,
  readRateLimitReset,
  safeProviderMessage,
  type ProviderRequestOptions,
  type TokenSet,
} from '@/lib/integrations/oauth';

// X OAuth 2.0 with PKCE (confidential client) and the post endpoint.
// Tokens are returned to the caller only. Nothing here logs or prints a token.

export const X_SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'offline.access'];
export const X_AUTHORIZE_URL = 'https://x.com/i/oauth2/authorize';
export const X_TOKEN_URL = 'https://api.x.com/2/oauth2/token';
export const X_API_BASE = 'https://api.x.com';

export type XCredentials = { clientId: string; clientSecret: string };

export function xCredentials(): XCredentials | null {
  const clientId = process.env.X_CLIENT_ID?.trim();
  const clientSecret = process.env.X_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

export function xConfigured(): boolean {
  return Boolean(xCredentials());
}

export function xAuthorizeUrl(
  input: { clientId: string; redirectUri: string; state: string; codeChallenge: string },
  options: ProviderRequestOptions = {},
): string {
  const url = new URL(options.authorizeUrl ?? X_AUTHORIZE_URL);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('scope', X_SCOPES.join(' '));
  url.searchParams.set('state', input.state);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

type TokenReply = { tokens?: TokenSet; error?: string; status?: number };

async function xTokenRequest(body: URLSearchParams, options: ProviderRequestOptions = {}): Promise<TokenReply> {
  const creds = xCredentials();
  if (!creds) {
    return { error: 'X credentials are not set on the server.' };
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  try {
    const response = await fetchImpl(options.tokenUrl ?? X_TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      return { error: safeProviderMessage(payload, response.status), status: response.status };
    }
    const tokens = normalizeTokenPayload(payload, X_SCOPES);
    if (!tokens) {
      return { error: 'X returned an unexpected token response.', status: 502 };
    }
    return { tokens };
  } catch {
    return { error: 'X did not answer the token request.' };
  }
}

export async function xExchangeCode(
  input: { code: string; codeVerifier: string; redirectUri: string },
  options: ProviderRequestOptions = {},
): Promise<TokenReply> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirectUri,
    code_verifier: input.codeVerifier,
  });
  return xTokenRequest(body, options);
}

export async function xRefreshToken(refreshToken: string, options: ProviderRequestOptions = {}): Promise<TokenReply> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
  return xTokenRequest(body, options);
}

export async function xMe(
  accessToken: string,
  options: ProviderRequestOptions = {},
): Promise<{ user?: { id: string; username: string }; error?: string; status?: number }> {
  const base = (options.apiBase ?? X_API_BASE).replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(`${base}/2/users/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => null)) as {
      data?: { id?: string; username?: string };
    } | null;
    if (!response.ok) {
      return { error: safeProviderMessage(payload, response.status), status: response.status };
    }
    if (!payload?.data?.id || !payload.data.username) {
      return { error: 'X did not return the account details.', status: 502 };
    }
    return { user: { id: String(payload.data.id), username: String(payload.data.username) } };
  } catch {
    return { error: 'X did not answer the profile request.' };
  }
}

export type ProviderPostResult = {
  posted?: { id: string; url: string | null };
  error?: string;
  status?: number;
  kind?: 'auth' | 'rate_limit' | 'failed';
  resetAt?: string | null;
};

export async function xCreatePost(
  accessToken: string,
  input: { text: string; handle: string },
  options: ProviderRequestOptions = {},
): Promise<ProviderPostResult> {
  const base = (options.apiBase ?? X_API_BASE).replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(`${base}/2/tweets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: input.text }),
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => null)) as { data?: { id?: string } } | null;
    if (!response.ok) {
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
    const id = payload?.data?.id ? String(payload.data.id) : null;
    if (!id) {
      return { error: 'X accepted the request but returned no post id.', status: 502, kind: 'failed' };
    }
    const handle = input.handle.replace(/^@/, '');
    return { posted: { id, url: handle ? `https://x.com/${handle}/status/${id}` : null } };
  } catch {
    return { error: 'X did not answer the post request. Check the account before a retry.', kind: 'failed' };
  }
}
