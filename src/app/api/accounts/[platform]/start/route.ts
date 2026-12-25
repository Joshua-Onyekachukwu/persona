import { linkedinAuthorizeUrl, linkedinConfigured, linkedinCredentials } from '@/lib/integrations/linkedin';
import {
  callbackUrl,
  encodeOAuthCookie,
  oauthCookieName,
  oauthStateMaxAgeSeconds,
  pkceChallenge,
  randomToken,
  type OAuthPlatform,
  type OAuthState,
} from '@/lib/integrations/oauth';
import { xAuthorizeUrl, xConfigured, xCredentials } from '@/lib/integrations/x';
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

// Starts the OAuth consent screen for X or LinkedIn. The cookie keeps the
// state, the brand and the PKCE verifier for ten minutes. The callback checks
// that the signed-in person still owns the brand before any token is saved.

export async function GET(request: NextRequest, context: { params: Promise<{ platform: string }> }) {
  const { platform: raw } = await context.params;
  const platform: OAuthPlatform | null = raw === 'x' || raw === 'linkedin' ? raw : null;
  const brandId = request.nextUrl.searchParams.get('brandId') ?? '';

  if (!platform) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  if (!/^[0-9a-f-]{36}$/i.test(brandId)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const back = (code: string) =>
    NextResponse.redirect(new URL(`/dashboard/brands/${brandId}/accounts?error=${code}`, request.url));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { data: brand } = await supabase.from('brands').select('id').eq('id', brandId).maybeSingle();
  if (!brand) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const configured = platform === 'x' ? xConfigured() : linkedinConfigured();
  if (!configured) {
    return back('not_configured');
  }

  const redirectUri = callbackUrl(platform, request.url);
  const state = randomToken(32);
  const stateRow: OAuthState = { state, platform, brandId, createdAt: Date.now() };
  let authorizeUrl: string;

  if (platform === 'x') {
    const creds = xCredentials();
    if (!creds) {
      return back('not_configured');
    }
    const codeVerifier = randomToken(48);
    stateRow.codeVerifier = codeVerifier;
    authorizeUrl = xAuthorizeUrl({
      clientId: creds.clientId,
      redirectUri,
      state,
      codeChallenge: pkceChallenge(codeVerifier),
    });
  } else {
    const creds = linkedinCredentials();
    if (!creds) {
      return back('not_configured');
    }
    authorizeUrl = linkedinAuthorizeUrl({ clientId: creds.clientId, redirectUri, state });
  }

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(oauthCookieName, encodeOAuthCookie(stateRow), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/accounts',
    maxAge: oauthStateMaxAgeSeconds,
  });
  return response;
}
