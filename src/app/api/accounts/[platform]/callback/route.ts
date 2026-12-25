import { writeAudit } from '@/lib/agent/audit';
import { linkedinExchangeCode, linkedinUserInfo } from '@/lib/integrations/linkedin';
import {
  callbackUrl,
  decodeOAuthCookie,
  oauthCookieName,
  platformLabel,
  type OAuthPlatform,
  type OAuthState,
} from '@/lib/integrations/oauth';
import { saveAccountToken } from '@/lib/integrations/token-vault';
import { xExchangeCode, xMe } from '@/lib/integrations/x';
import type { Db } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

// Handles the return from X or LinkedIn. It checks the state cookie, the
// signed-in user and brand ownership, exchanges the code, reads the account
// name, then stores the tokens encrypted. A token never appears in a log, a
// redirect or a page.

export async function GET(request: NextRequest, context: { params: Promise<{ platform: string }> }) {
  const { platform: raw } = await context.params;
  const platform: OAuthPlatform | null = raw === 'x' || raw === 'linkedin' ? raw : null;
  if (!platform) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const cookieValue = request.cookies.get(oauthCookieName)?.value;
  const savedState: OAuthState | null = decodeOAuthCookie(cookieValue);

  const redirectTo = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.cookies.set(oauthCookieName, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/accounts',
      maxAge: 0,
    });
    return response;
  };

  const brandId = savedState?.brandId;
  const back = (code: string) => {
    const suffix = brandId ? `/dashboard/brands/${brandId}/accounts?error=${code}` : `/dashboard?error=${code}`;
    return redirectTo(suffix);
  };

  const providerError = request.nextUrl.searchParams.get('error');
  if (providerError) {
    return back('denied');
  }

  const state = request.nextUrl.searchParams.get('state');
  const code = request.nextUrl.searchParams.get('code');
  if (!savedState || !brandId || savedState.platform !== platform || !state || state !== savedState.state) {
    return back('state');
  }
  if (!code) {
    return back('missing_code');
  }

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

  const redirectUri = callbackUrl(platform, request.url);
  const label = platformLabel(platform);
  const handleFailure = async (reason: string) => {
    await writeAudit({
      brand_id: brandId,
      action: 'account_connect_failed',
      target: platform,
      metadata: { platform, reason: reason.slice(0, 160) },
    });
    return back('token');
  };

  try {
    if (platform === 'x') {
      if (!savedState.codeVerifier) {
        return back('state');
      }
      const exchanged = await xExchangeCode({ code, codeVerifier: savedState.codeVerifier, redirectUri });
      if (!exchanged.tokens) {
        return handleFailure(exchanged.error ?? 'Token exchange failed.');
      }
      const me = await xMe(exchanged.tokens.accessToken);
      if (!me.user) {
        return handleFailure(me.error ?? 'Profile lookup failed.');
      }
      const saved = await saveAccountToken(supabase as unknown as Db, brandId, {
        platform: 'x',
        handle: me.user.username,
        token: exchanged.tokens.accessToken,
        refreshToken: exchanged.tokens.refreshToken,
        scopes: exchanged.tokens.scopes,
        expiresAt: exchanged.tokens.expiresAt,
        externalId: me.user.id,
      });
      if (saved.error || !saved.account) {
        return handleFailure(saved.error ?? 'Account save failed.');
      }
      await writeAudit({
        brand_id: brandId,
        action: 'account_connected',
        target: saved.account.id,
        metadata: { platform: 'x', handle: me.user.username, method: 'oauth' },
      });
      await supabase.from('agent_activity').insert({
        brand_id: brandId,
        kind: 'account',
        ref_id: saved.account.id,
        summary: `Connected the X account @${me.user.username} with OAuth.`,
      });
      return redirectTo(`/dashboard/brands/${brandId}/accounts?connected=x`);
    }

    const exchanged = await linkedinExchangeCode({ code, redirectUri });
    if (!exchanged.tokens) {
      return handleFailure(exchanged.error ?? 'Token exchange failed.');
    }
    const info = await linkedinUserInfo(exchanged.tokens.accessToken);
    if (!info.user) {
      return handleFailure(info.error ?? 'Profile lookup failed.');
    }
    const saved = await saveAccountToken(supabase as unknown as Db, brandId, {
      platform: 'linkedin',
      handle: info.user.handle,
      token: exchanged.tokens.accessToken,
      refreshToken: exchanged.tokens.refreshToken,
      scopes: exchanged.tokens.scopes,
      expiresAt: exchanged.tokens.expiresAt,
      externalId: info.user.id,
    });
    if (saved.error || !saved.account) {
      return handleFailure(saved.error ?? 'Account save failed.');
    }
    await writeAudit({
      brand_id: brandId,
      action: 'account_connected',
      target: saved.account.id,
      metadata: { platform: 'linkedin', handle: info.user.handle, method: 'oauth' },
    });
    await supabase.from('agent_activity').insert({
      brand_id: brandId,
      kind: 'account',
      ref_id: saved.account.id,
      summary: `Connected the LinkedIn account ${info.user.name ?? info.user.handle} with OAuth.`,
    });
    return redirectTo(`/dashboard/brands/${brandId}/accounts?connected=linkedin`);
  } catch {
    // Never surface a token or a raw provider body.
    return handleFailure(`${label} callback failed.`);
  }
}
