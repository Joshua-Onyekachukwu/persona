import { createHash, randomBytes } from 'node:crypto';

export type OAuthPlatform = 'x' | 'linkedin';

export type ProviderRequestOptions = {
  fetchImpl?: typeof fetch;
  authorizeUrl?: string;
  tokenUrl?: string;
  apiBase?: string;
};

export type TokenSet = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
  scopes: string[];
};

export const oauthCookieName = 'persona_oauth';
export const oauthStateMaxAgeSeconds = 600;

export type OAuthState = {
  state: string;
  platform: OAuthPlatform;
  brandId: string;
  codeVerifier?: string;
  createdAt: number;
};

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function appBaseUrl(fallbackOrigin: string): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  return (raw || fallbackOrigin).replace(/\/+$/, '');
}

export function callbackUrl(platform: OAuthPlatform, fallbackOrigin: string): string {
  return `${appBaseUrl(fallbackOrigin)}/api/accounts/${platform}/callback`;
}

export function platformLabel(platform: OAuthPlatform): string {
  return platform === 'x' ? 'X' : 'LinkedIn';
}

export function encodeOAuthCookie(value: OAuthState): string {
  return encodeURIComponent(JSON.stringify(value));
}

export function decodeOAuthCookie(raw: string | undefined, now = Date.now()): OAuthState | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<OAuthState>;
    if (
      typeof parsed.state !== 'string' ||
      parsed.state.length < 16 ||
      (parsed.platform !== 'x' && parsed.platform !== 'linkedin') ||
      typeof parsed.brandId !== 'string' ||
      !/^[0-9a-f-]{36}$/i.test(parsed.brandId) ||
      typeof parsed.createdAt !== 'number' ||
      now - parsed.createdAt > oauthStateMaxAgeSeconds * 1000 ||
      now < parsed.createdAt - 60_000
    ) {
      return null;
    }
    return {
      state: parsed.state,
      platform: parsed.platform,
      brandId: parsed.brandId,
      codeVerifier: typeof parsed.codeVerifier === 'string' ? parsed.codeVerifier : undefined,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

// Reads a token response into one shape. Missing access_token returns null.
export function normalizeTokenPayload(payload: Record<string, unknown> | null, fallbackScopes: string[]): TokenSet | null {
  if (!payload || typeof payload.access_token !== 'string' || !payload.access_token) {
    return null;
  }
  const rawExpires = payload.expires_in;
  const expiresIn = typeof rawExpires === 'number' ? rawExpires : Number(rawExpires);
  const expiresAt =
    Number.isFinite(expiresIn) && expiresIn > 0 ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;
  const refreshToken =
    typeof payload.refresh_token === 'string' && payload.refresh_token ? payload.refresh_token : null;
  const rawScope = typeof payload.scope === 'string' ? payload.scope : '';
  const scopes = rawScope
    .split(/[\s,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);
  return {
    accessToken: payload.access_token,
    refreshToken,
    expiresAt,
    scopes: scopes.length > 0 ? scopes : fallbackScopes,
  };
}

// A short, safe message from a provider error body. Never includes a token or
// a request header.
export function safeProviderMessage(payload: unknown, status: number): string {
  let detail = '';
  if (payload && typeof payload === 'object') {
    const row = payload as Record<string, unknown>;
    const raw = row.error_description ?? row.message ?? row.detail ?? row.title ?? row.error;
    if (typeof raw === 'string') {
      detail = raw.replace(/\s+/g, ' ').trim().slice(0, 160);
    }
  }
  const label = status === 401 || status === 403 ? 'The platform rejected the token' : 'The platform returned an error';
  return detail ? `${label} (HTTP ${status}): ${detail}` : `${label} (HTTP ${status}).`;
}

export function readRateLimitReset(headers: Headers, now = new Date()): string | null {
  const retryAfter = headers.get('retry-after');
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      return new Date(now.getTime() + seconds * 1000).toISOString();
    }
  }
  const reset = headers.get('x-rate-limit-reset');
  if (reset) {
    const epochSeconds = Number(reset);
    if (Number.isFinite(epochSeconds) && epochSeconds > 0) {
      return new Date(epochSeconds * 1000).toISOString();
    }
  }
  return null;
}
