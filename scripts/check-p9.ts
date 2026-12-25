// P9 check. Starts a local mock X/LinkedIn server and proves OAuth exchange,
// encrypted token storage, token refresh, the publish path, the permission
// gate, rate limits and reconnect handling. Creates one temporary brand and
// deletes it in finally. Never prints a token.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { setBrandPaused, setPermission } from '../src/lib/agent/autonomy';
import { runDueContent } from '../src/lib/agent/calendar';
import { linkedinAuthorizeUrl, linkedinExchangeCode, linkedinUserInfo } from '../src/lib/integrations/linkedin';
import {
  callbackUrl,
  decodeOAuthCookie,
  encodeOAuthCookie,
  pkceChallenge,
  type ProviderRequestOptions,
} from '../src/lib/integrations/oauth';
import { publishApprovedContent } from '../src/lib/integrations/publish';
import { ensureFreshToken, refreshExpiringTokens } from '../src/lib/integrations/token-refresh';
import { readAccountAuth, saveAccountToken, updateAccountTokens } from '../src/lib/integrations/token-vault';
import { xAuthorizeUrl, xExchangeCode, xMe, xRefreshToken } from '../src/lib/integrations/x';
import type { Db } from '../src/lib/supabase/db';

const env: Record<string, string> = {};
for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) {
    env[match[1]] = match[2].replace(/^"|"$/g, '');
  }
}
Object.assign(process.env, env);

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
}) as unknown as Db;

let failures = 0;
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) {
    failures += 1;
  }
}

type Call = { method: string; path: string; headers: Record<string, string>; body: string };

async function startMock() {
  const calls: Call[] = [];
  let tweetCount = 0;
  let liPostCount = 0;
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      const path = req.url ?? '/';
      const method = req.method ?? 'GET';
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        headers[key.toLowerCase()] = Array.isArray(value) ? value.join(',') : String(value ?? '');
      }
      calls.push({ method, path, headers, body });

      const send = (status: number, payload?: unknown, extra: Record<string, string> = {}) => {
        res.writeHead(status, { 'Content-Type': 'application/json', ...extra });
        res.end(payload === undefined ? '' : JSON.stringify(payload));
      };
      const bearer = (headers.authorization ?? '').replace(/^Bearer\s+/i, '');
      const form = new URLSearchParams(body);

      if (method === 'POST' && path === '/x/oauth2/token') {
        const expected = `Basic ${Buffer.from('test-x-client:test-x-secret').toString('base64')}`;
        if (headers.authorization !== expected) {
          return send(401, { error: 'invalid_client' });
        }
        if (form.get('grant_type') === 'authorization_code') {
          if (form.get('code') === 'x-code' && form.get('code_verifier') === 'x-verifier') {
            return send(200, {
              access_token: 'x-access-1',
              refresh_token: 'x-refresh-1',
              expires_in: 7200,
              scope: 'tweet.read tweet.write users.read offline.access',
              token_type: 'bearer',
            });
          }
          return send(400, { error: 'invalid_grant', error_description: 'Bad code' });
        }
        if (form.get('grant_type') === 'refresh_token') {
          const token = form.get('refresh_token');
          if (token === 'x-refresh-1') {
            return send(200, {
              access_token: 'x-access-2',
              refresh_token: 'x-refresh-2',
              expires_in: 7200,
              scope: 'tweet.read tweet.write users.read offline.access',
            });
          }
          return send(400, { error: 'invalid_grant', error_description: 'Refresh token revoked' });
        }
        return send(400, { error: 'unsupported_grant_type' });
      }

      if (method === 'GET' && path === '/x/2/users/me') {
        if (bearer === 'x-access-1' || bearer === 'x-access-2') {
          return send(200, { data: { id: 'x-user-1', username: 'testhandle' } });
        }
        return send(401, { title: 'Unauthorized' });
      }

      if (method === 'POST' && path === '/x/2/tweets') {
        if (bearer !== 'x-access-1' && bearer !== 'x-access-2') {
          return send(401, { title: 'Unauthorized' });
        }
        let text = '';
        try {
          text = String((JSON.parse(body) as { text?: string }).text ?? '');
        } catch {
          return send(400, { title: 'Bad JSON' });
        }
        if (text.includes('auth-fail')) {
          return send(401, { title: 'Unauthorized' });
        }
        if (text.includes('rate-limit')) {
          return send(429, { title: 'Too Many Requests' }, { 'x-rate-limit-reset': String(Math.floor(Date.now() / 1000) + 900) });
        }
        tweetCount += 1;
        return send(201, { data: { id: `tweet-${tweetCount}`, text } });
      }

      if (method === 'POST' && path === '/li/oauth/v2/accessToken') {
        if (form.get('client_id') !== 'test-li-client' || form.get('client_secret') !== 'test-li-secret') {
          return send(401, { error: 'invalid_client' });
        }
        if (form.get('grant_type') === 'authorization_code') {
          if (form.get('code') === 'li-code') {
            return send(200, { access_token: 'li-access-1', expires_in: 5184000, scope: 'openid profile w_member_social' });
          }
          return send(400, { error: 'invalid_request' });
        }
        if (form.get('grant_type') === 'refresh_token') {
          if (form.get('refresh_token') === 'li-refresh-1') {
            return send(200, { access_token: 'li-access-2', expires_in: 5184000 });
          }
          return send(400, { error: 'invalid_request' });
        }
        return send(400, { error: 'unsupported_grant_type' });
      }

      if (method === 'GET' && path === '/li/v2/userinfo') {
        if (bearer === 'li-access-1' || bearer === 'li-access-2') {
          return send(200, { sub: 'li-member-1', name: 'Test Member', preferred_username: 'test-member' });
        }
        return send(401, { message: 'Invalid access token' });
      }

      if (method === 'POST' && path === '/li/rest/posts') {
        if (bearer !== 'li-access-1' && bearer !== 'li-access-2') {
          return send(401, { message: 'Invalid access token' });
        }
        if (!headers['linkedin-version']) {
          return send(400, { message: 'Missing LinkedIn-Version' });
        }
        let payload: { author?: string; commentary?: string } = {};
        try {
          payload = JSON.parse(body) as { author?: string; commentary?: string };
        } catch {
          return send(400, { message: 'Bad JSON' });
        }
        const commentary = payload.commentary ?? '';
        if (commentary.includes('auth-fail')) {
          return send(401, { message: 'Invalid access token' });
        }
        if (commentary.includes('rate-limit')) {
          return send(429, { message: 'Too many requests' }, { 'retry-after': '600' });
        }
        liPostCount += 1;
        return send(201, undefined, { 'x-restli-id': `urn:li:share:${liPostCount}` });
      }

      return send(404, { error: 'not found' });
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    calls,
    base: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

async function main() {
  const { data: real } = await db
    .from('brands')
    .select('owner_id')
    .eq('id', '72509da4-7dea-4b23-ab5e-a84004c61bd4')
    .maybeSingle();
  if (!real) {
    throw new Error('Real brand not found.');
  }

  const oauthKeys = ['X_CLIENT_ID', 'X_CLIENT_SECRET', 'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'];
  const originalOAuth: Record<string, string | undefined> = {};
  for (const key of oauthKeys) {
    originalOAuth[key] = process.env[key];
  }
  process.env.X_CLIENT_ID = 'test-x-client';
  process.env.X_CLIENT_SECRET = 'test-x-secret';
  process.env.LINKEDIN_CLIENT_ID = 'test-li-client';
  process.env.LINKEDIN_CLIENT_SECRET = 'test-li-secret';

  const mock = await startMock();
  const xHttp: ProviderRequestOptions = { fetchImpl: fetch, tokenUrl: `${mock.base}/x/oauth2/token`, apiBase: `${mock.base}/x` };
  const liHttp: ProviderRequestOptions = { fetchImpl: fetch, tokenUrl: `${mock.base}/li/oauth/v2/accessToken`, apiBase: `${mock.base}/li` };

  let brandId: string | null = null;

  try {
    // PKCE, state cookie and authorize URLs.
    const verifier = 'test-verifier';
    check(
      'PKCE challenge is S256 of the verifier',
      pkceChallenge(verifier) === createHash('sha256').update(verifier).digest('base64url'),
    );
    const brandForState = '00000000-0000-0000-0000-000000000000';
    const stateRow = {
      state: 's'.repeat(32),
      platform: 'x' as const,
      brandId: brandForState,
      codeVerifier: verifier,
      createdAt: Date.now(),
    };
    const decoded = decodeOAuthCookie(encodeOAuthCookie(stateRow));
    check('OAuth state cookie round-trips', decoded?.state === stateRow.state && decoded.codeVerifier === verifier);
    check(
      'an expired OAuth state cookie is rejected',
      decodeOAuthCookie(encodeOAuthCookie({ ...stateRow, createdAt: Date.now() - 20 * 60 * 1000 })) === null,
    );
    const xUrl = new URL(
      xAuthorizeUrl({ clientId: 'cid', redirectUri: 'https://app.test/api/accounts/x/callback', state: 'st', codeChallenge: pkceChallenge(verifier) }),
    );
    check(
      'X authorize URL carries PKCE and write scope',
      xUrl.searchParams.get('code_challenge_method') === 'S256' &&
        (xUrl.searchParams.get('scope') ?? '').includes('tweet.write') &&
        (xUrl.searchParams.get('scope') ?? '').includes('offline.access'),
    );
    const liUrl = new URL(
      linkedinAuthorizeUrl({ clientId: 'cid', redirectUri: 'https://app.test/api/accounts/linkedin/callback', state: 'st' }),
    );
    check(
      'LinkedIn authorize URL carries w_member_social',
      (liUrl.searchParams.get('scope') ?? '').includes('w_member_social'),
    );
    check('callback URL points at the callback route', callbackUrl('x', 'https://app.test').endsWith('/api/accounts/x/callback'));

    // OAuth exchange against the mock.
    const xTokens = await xExchangeCode(
      { code: 'x-code', codeVerifier: 'x-verifier', redirectUri: callbackUrl('x', 'https://app.test') },
      xHttp,
    );
    check(
      'X code exchange returns access and refresh tokens',
      xTokens.tokens?.accessToken === 'x-access-1' &&
        xTokens.tokens.refreshToken === 'x-refresh-1' &&
        Boolean(xTokens.tokens.expiresAt),
    );
    const xProfile = await xMe('x-access-1', xHttp);
    check('X profile returns the handle', xProfile.user?.username === 'testhandle' && xProfile.user?.id === 'x-user-1');
    const badX = await xExchangeCode(
      { code: 'bad-code', codeVerifier: 'x-verifier', redirectUri: callbackUrl('x', 'https://app.test') },
      xHttp,
    );
    check('a bad X code returns an error, not a token', Boolean(badX.error) && !badX.tokens);

    const liTokens = await linkedinExchangeCode(
      { code: 'li-code', redirectUri: callbackUrl('linkedin', 'https://app.test') },
      liHttp,
    );
    check('LinkedIn code exchange returns an access token', liTokens.tokens?.accessToken === 'li-access-1');
    const liProfile = await linkedinUserInfo('li-access-1', liHttp);
    check(
      'LinkedIn profile returns member id and handle',
      liProfile.user?.id === 'li-member-1' && liProfile.user?.handle === 'test-member',
    );
    const xRefresh = await xRefreshToken('x-refresh-1', xHttp);
    check(
      'X refresh rotates both tokens',
      xRefresh.tokens?.accessToken === 'x-access-2' && xRefresh.tokens.refreshToken === 'x-refresh-2',
    );
    const badRefresh = await xRefreshToken('revoked-token', xHttp);
    check('a revoked refresh token returns an error', Boolean(badRefresh.error) && badRefresh.status === 400);

    // Temporary brand.
    const { data: temp, error: brandError } = await db
      .from('brands')
      .insert({
        owner_id: real.owner_id,
        name: 'P9 temporary check',
        slug: `p9-check-${Date.now()}`,
        kind: 'personal',
      })
      .select('id')
      .single();
    if (brandError || !temp) {
      throw new Error(brandError?.message ?? 'Temporary brand failed.');
    }
    brandId = temp.id as string;
    const activeBrandId = brandId;

    const future = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    // Token storage: access and refresh tokens are encrypted.
    const savedX = await saveAccountToken(db, activeBrandId, {
      platform: 'x',
      handle: 'testhandle',
      token: 'x-access-1',
      refreshToken: 'x-refresh-1',
      scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
      expiresAt: future,
      externalId: 'x-user-1',
    });
    const xAccountId = savedX.account?.id as string;
    check('X account saves', Boolean(xAccountId) && savedX.account?.status === 'active');
    const { data: rawX } = await db
      .from('connected_accounts')
      .select('token_ciphertext, refresh_ciphertext, external_id')
      .eq('id', xAccountId)
      .maybeSingle();
    check(
      'access and refresh tokens are not stored in plain text',
      Boolean(rawX?.token_ciphertext) &&
        Boolean(rawX?.refresh_ciphertext) &&
        !String(rawX?.token_ciphertext).includes('x-access-1') &&
        !String(rawX?.refresh_ciphertext).includes('x-refresh-1'),
    );
    const authX = await readAccountAuth(db, activeBrandId, xAccountId);
    check(
      'the vault opens both tokens for the server',
      authX.auth?.accessToken === 'x-access-1' &&
        authX.auth.refreshToken === 'x-refresh-1' &&
        authX.auth.externalId === 'x-user-1',
    );

    const makeDraft = async (platform: 'x' | 'linkedin', body: string, status = 'approved') => {
      const { data, error } = await db
        .from('content_items')
        .insert({
          brand_id: activeBrandId,
          platform,
          kind: 'post',
          body,
          status,
          draft_source: 'person',
          context_refs: [],
          draft_checks: [],
        })
        .select('id')
        .single();
      if (error || !data) {
        throw new Error(error?.message ?? 'Draft insert failed.');
      }
      return data.id as string;
    };

    // Publish on X through the mock.
    const xDraft = await makeDraft('x', 'A short note about reliable platform work.');
    const xPublish = await publishApprovedContent(db, activeBrandId, xDraft, { trigger: 'user', http: xHttp });
    check(
      'an approved X draft publishes and stores the post URL',
      xPublish.ok &&
        xPublish.status === 'published' &&
        /^https:\/\/x\.com\/testhandle\/status\/tweet-\d+$/.test(xPublish.url ?? ''),
      xPublish.error ?? xPublish.url ?? '',
    );
    const { data: xRow } = await db
      .from('content_items')
      .select('status, published_at, external_url, scheduled_for, draft_checks')
      .eq('id', xDraft)
      .maybeSingle();
    check(
      'the draft row becomes published with checks saved',
      xRow?.status === 'published' &&
        Boolean(xRow?.published_at) &&
        xRow?.external_url === xPublish.url &&
        xRow?.scheduled_for === null &&
        Array.isArray(xRow?.draft_checks) &&
        xRow.draft_checks.length > 0 &&
        xRow.draft_checks.every((row: { ok?: boolean }) => row.ok === true),
    );
    const { data: xAudit } = await db
      .from('audit_logs')
      .select('metadata')
      .eq('brand_id', activeBrandId)
      .eq('action', 'post_published');
    check(
      'publish writes an audit row with the platform and post id',
      (xAudit ?? []).some(
        (row: { metadata?: { platform?: string; postId?: string } }) =>
          row.metadata?.platform === 'x' && Boolean(row.metadata?.postId),
      ),
    );
    const { data: xActivity } = await db
      .from('agent_activity')
      .select('summary')
      .eq('brand_id', activeBrandId)
      .eq('kind', 'publish');
    check('publish writes an activity line', (xActivity ?? []).length === 1);
    const tweetsBefore = mock.calls.filter((call) => call.method === 'POST' && call.path === '/x/2/tweets').length;
    const xAgain = await publishApprovedContent(db, activeBrandId, xDraft, { trigger: 'user', http: xHttp });
    const tweetsAfter = mock.calls.filter((call) => call.method === 'POST' && call.path === '/x/2/tweets').length;
    check(
      'a second publish does not post twice',
      xAgain.status === 'already_published' && tweetsBefore === tweetsAfter,
      `tweet calls ${tweetsBefore} -> ${tweetsAfter}`,
    );

    // Permission gate.
    const gateDraft = await makeDraft('x', 'Notes on keeping a small service steady.');
    await setBrandPaused(db, activeBrandId, true);
    const pausedResult = await publishApprovedContent(db, activeBrandId, gateDraft, { trigger: 'user', http: xHttp });
    const { data: pausedRow } = await db.from('content_items').select('status').eq('id', gateDraft).maybeSingle();
    check(
      'a paused brand cannot publish',
      !pausedResult.ok && pausedResult.rule === 'brand_paused' && pausedRow?.status === 'approved',
      pausedResult.rule ?? pausedResult.error ?? '',
    );
    await setBrandPaused(db, activeBrandId, false);

    await setPermission(db, activeBrandId, 'publish_post', 'off');
    const offResult = await publishApprovedContent(db, activeBrandId, gateDraft, { trigger: 'user', http: xHttp });
    check(
      'publish turned off is blocked by the gate',
      !offResult.ok && offResult.rule === 'permission:off',
      offResult.rule ?? '',
    );

    await setPermission(db, activeBrandId, 'publish_post', 'auto');
    const autoResult = await publishApprovedContent(db, activeBrandId, gateDraft, { trigger: 'agent', http: xHttp });
    check(
      'an agent publish waits when the platform rule is not open',
      !autoResult.ok && autoResult.status === 'blocked' && (autoResult.rule ?? '').startsWith('platform:x'),
      autoResult.rule ?? '',
    );
    await setPermission(db, activeBrandId, 'publish_post', 'ask');

    // Missing app keys.
    process.env.X_CLIENT_ID = '';
    process.env.X_CLIENT_SECRET = '';
    const noKeys = await publishApprovedContent(db, activeBrandId, gateDraft, { trigger: 'user', http: xHttp });
    check('missing app keys stop the publish with a clear status', noKeys.status === 'not_configured');
    process.env.X_CLIENT_ID = 'test-x-client';
    process.env.X_CLIENT_SECRET = 'test-x-secret';

    // LinkedIn: no account, then connect and publish.
    const liDraft = await makeDraft('linkedin', 'A short hello about building useful community events.');
    const noAccount = await publishApprovedContent(db, activeBrandId, liDraft, { trigger: 'user', http: liHttp });
    check('LinkedIn without an account returns no_account', noAccount.status === 'no_account');

    const savedLi = await saveAccountToken(db, activeBrandId, {
      platform: 'linkedin',
      handle: 'test-member',
      token: 'li-access-1',
      scopes: ['openid', 'profile', 'w_member_social'],
      expiresAt: future,
      externalId: null,
    });
    const liAccountId = savedLi.account?.id as string;
    const liPublish = await publishApprovedContent(db, activeBrandId, liDraft, { trigger: 'user', http: liHttp });
    const liCalls = mock.calls.filter((call) => call.method === 'POST' && call.path === '/li/rest/posts');
    const liBody = liCalls.length > 0 ? (JSON.parse(liCalls[liCalls.length - 1].body) as { author?: string } | null) : null;
    check(
      'an approved LinkedIn draft publishes as the member',
      liPublish.ok &&
        liPublish.status === 'published' &&
        (liPublish.url ?? '').includes('linkedin.com/feed/update/urn:li:share:'),
      liPublish.error ?? liPublish.url ?? '',
    );
    check(
      'LinkedIn post uses the member URN and API headers',
      liBody?.author === 'urn:li:person:li-member-1' &&
        liCalls[liCalls.length - 1]?.headers['linkedin-version'] !== undefined &&
        liCalls[liCalls.length - 1]?.headers['authorization']?.startsWith('Bearer '),
    );

    // Rate limit on LinkedIn.
    const rateDraft = await makeDraft('linkedin', 'A post on rate-limit safety for busy teams.');
    const rateResult = await publishApprovedContent(db, activeBrandId, rateDraft, { trigger: 'user', http: liHttp });
    const { data: rateRow } = await db.from('content_items').select('status').eq('id', rateDraft).maybeSingle();
    const { data: rateAudit } = await db
      .from('audit_logs')
      .select('metadata')
      .eq('brand_id', activeBrandId)
      .eq('action', 'action_stopped');
    check(
      'a platform rate limit stops the publish and keeps the draft approved',
      rateResult.status === 'rate_limited' &&
        rateRow?.status === 'approved' &&
        (rateAudit ?? []).some(
          (row: { metadata?: { rule?: string } }) => row.metadata?.rule === 'platform_rate_limit',
        ),
    );

    // Scheduled token refresh.
    await updateAccountTokens(db, activeBrandId, liAccountId, {
      token: 'li-access-1',
      refreshToken: 'li-refresh-1',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    const sweep = await refreshExpiringTokens(db, activeBrandId, { http: liHttp });
    const authLi = await readAccountAuth(db, activeBrandId, liAccountId);
    check(
      'the refresh sweep renews a token that expires within the hour',
      sweep.refreshed === 1 &&
        authLi.auth?.accessToken === 'li-access-2' &&
        authLi.auth.refreshToken === 'li-refresh-1',
      `refreshed ${sweep.refreshed}`,
    );

    // X refresh at publish time with rotation.
    await updateAccountTokens(db, activeBrandId, xAccountId, {
      token: 'x-access-1',
      refreshToken: 'x-refresh-1',
      expiresAt: new Date(Date.now() - 60 * 1000).toISOString(),
    });
    const refreshDraft = await makeDraft('x', 'Notes from a quiet week of small service fixes.');
    const refreshPublish = await publishApprovedContent(db, activeBrandId, refreshDraft, { trigger: 'user', http: xHttp });
    const authXRotated = await readAccountAuth(db, activeBrandId, xAccountId);
    const refreshCalls = mock.calls.filter(
      (call) => call.method === 'POST' && call.path === '/x/oauth2/token' && call.body.includes('grant_type=refresh_token'),
    );
    check(
      'an expired X token refreshes before publish and rotates the refresh token',
      refreshPublish.ok &&
        authXRotated.auth?.accessToken === 'x-access-2' &&
        authXRotated.auth.refreshToken === 'x-refresh-2' &&
        refreshCalls.length >= 1,
      refreshPublish.error ?? `refresh calls ${refreshCalls.length}`,
    );

    // Auth failure marks the account for reconnect.
    const authDraft = await makeDraft('x', 'A quick test of auth-fail handling on X.');
    const authResult = await publishApprovedContent(db, activeBrandId, authDraft, { trigger: 'user', http: xHttp });
    const { data: xAfterAuth } = await db
      .from('connected_accounts')
      .select('status, token_ciphertext, refresh_ciphertext')
      .eq('id', xAccountId)
      .maybeSingle();
    const { data: reconnectNotice } = await db
      .from('notifications')
      .select('title')
      .eq('brand_id', activeBrandId)
      .ilike('title', '%reconnect%');
    check(
      'a rejected token sets needs_reconnect and clears both tokens',
      authResult.status === 'needs_reconnect' &&
        xAfterAuth?.status === 'needs_reconnect' &&
        xAfterAuth?.token_ciphertext === null &&
        xAfterAuth?.refresh_ciphertext === null &&
        (reconnectNotice ?? []).length === 1,
      authResult.error ?? '',
    );
    const noActive = await publishApprovedContent(db, activeBrandId, authDraft, { trigger: 'user', http: xHttp });
    check('after a reconnect request, publish reports no active account', noActive.status === 'no_account');

    // A revoked refresh token sets needs_reconnect too.
    const savedBad = await saveAccountToken(db, activeBrandId, {
      platform: 'x',
      handle: 'stale-handle',
      token: 'x-access-1',
      refreshToken: 'revoked-token',
      scopes: ['tweet.write'],
      expiresAt: new Date(Date.now() - 60 * 1000).toISOString(),
      externalId: 'x-user-1',
    });
    const badAccountId = savedBad.account?.id as string;
    const staleDraft = await makeDraft('x', 'Another short test about refresh checks.');
    const staleResult = await publishApprovedContent(db, activeBrandId, staleDraft, { trigger: 'user', http: xHttp });
    const { data: staleAccount } = await db
      .from('connected_accounts')
      .select('status, token_ciphertext')
      .eq('id', badAccountId)
      .maybeSingle();
    check(
      'a rejected refresh sets needs_reconnect and clears the token',
      staleResult.status === 'needs_reconnect' &&
        staleAccount?.status === 'needs_reconnect' &&
        staleAccount?.token_ciphertext === null,
      staleResult.error ?? '',
    );

    // A LinkedIn auth failure follows the same reconnect path.
    const liAuthDraft = await makeDraft('linkedin', 'A short note about auth-fail checks.');
    const liAuthResult = await publishApprovedContent(db, activeBrandId, liAuthDraft, { trigger: 'user', http: liHttp });
    const { data: liAfterAuth } = await db
      .from('connected_accounts')
      .select('status, token_ciphertext')
      .eq('id', liAccountId)
      .maybeSingle();
    check(
      'a rejected LinkedIn token sets needs_reconnect',
      liAuthResult.status === 'needs_reconnect' &&
        liAfterAuth?.status === 'needs_reconnect' &&
        liAfterAuth?.token_ciphertext === null,
    );

    // Due runner with an approved draft and no active account: asks, never claims a publish.
    const dueDraft = await makeDraft('linkedin', 'A scheduled post about a calmer review routine.');
    await db
      .from('content_items')
      .update({ scheduled_for: new Date(Date.now() - 60_000).toISOString() })
      .eq('id', dueDraft)
      .eq('brand_id', activeBrandId);
    const due = await runDueContent(db, activeBrandId, new Date());
    const { data: dueRow } = await db.from('content_items').select('status').eq('id', dueDraft).maybeSingle();
    check(
      'the due runner does not mark a post published without an active account',
      due.published === 0 && dueRow?.status !== 'published',
      `published ${due.published}, status ${dueRow?.status}`,
    );

    // Fresh token helper on a dead account.
    const dead = await ensureFreshToken(db, activeBrandId, xAccountId);
    check('ensureFreshToken refuses an account that needs reconnect', !dead.token && Boolean(dead.error));
  } finally {
    for (const key of oauthKeys) {
      const value = originalOAuth[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    await mock.close();
    if (brandId) {
      const { error } = await db.from('brands').delete().eq('id', brandId);
      console.log(error ? `cleanup failed: ${error.message}` : `deleted temporary brand ${brandId} and its rows.`);
    }
  }

  console.log(failures === 0 ? 'All checks passed.' : `${failures} check(s) failed.`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
