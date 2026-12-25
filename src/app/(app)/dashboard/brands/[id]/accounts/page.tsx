import { AccountActions, ConnectAccountForm } from '@/components/dashboard/account-forms';
import { linkedinConfigured } from '@/lib/integrations/linkedin';
import { appBaseUrl } from '@/lib/integrations/oauth';
import { listAccounts } from '@/lib/integrations/token-vault';
import { xConfigured } from '@/lib/integrations/x';
import type { Db } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Accounts — Persona'),
};

const statusTone: Record<string, string> = {
  active: 'badge badge-green',
  needs_reconnect: 'badge badge-yellow',
  revoked: 'badge badge-gray-light',
};

const errorCopy: Record<string, string> = {
  not_configured:
    'The app keys for this platform are not set on the server. Add X_CLIENT_ID and X_CLIENT_SECRET, or LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET, to the environment.',
  denied: 'The platform consent screen was closed before access was granted.',
  state: 'The sign-in link expired or did not match. Press Connect again.',
  missing_code: 'The platform did not return a code. Press Connect again.',
  token: 'The platform did not finish the connection. Check the app keys and the callback URL, then try again.',
};

export default async function AccountsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const { id } = await params;
  const { connected, error } = (await searchParams) ?? {};
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const accounts = await listAccounts(supabase as unknown as Db, brand.id);

  const headerList = await headers();
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host');
  const proto =
    headerList.get('x-forwarded-proto') ??
    (host?.startsWith('127.0.0.1') || host?.startsWith('localhost') ? 'http' : 'https');
  const base = appBaseUrl(host ? `${proto}://${host}` : '');

  const providers = [
    {
      id: 'x' as const,
      label: 'X',
      ready: xConfigured(),
      env: 'X_CLIENT_ID and X_CLIENT_SECRET',
      scopes: 'tweet.read, tweet.write, users.read, offline.access',
    },
    {
      id: 'linkedin' as const,
      label: 'LinkedIn',
      ready: linkedinConfigured(),
      env: 'LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET',
      scopes: 'openid, profile, w_member_social',
    },
  ];

  const connectedMessage =
    connected === 'x' ? 'X account connected.' : connected === 'linkedin' ? 'LinkedIn account connected.' : null;

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Accounts</h1>
        <p className="mt-2 max-w-[720px]">
          Connect X or LinkedIn with OAuth. The access and refresh tokens are encrypted with AES-256-GCM on the server.
          They are never shown in the browser, a page or a log. An approved draft publishes through the connected
          account.
        </p>
      </div>

      {connectedMessage ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-2xl px-5 py-3 text-sm">
          {connectedMessage}
        </p>
      ) : null}
      {error && errorCopy[error] ? (
        <p role="alert" className="bg-ns-yellow/50 text-secondary rounded-2xl px-5 py-3 text-sm">
          {errorCopy[error]}
        </p>
      ) : null}

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Connect with OAuth</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[680px]">
          Press Connect and approve access on the platform screen. Persona reads the handle and stores the tokens
          encrypted. It never sees your password.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {providers.map((provider) => (
            <div key={provider.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-heading-6">{provider.label}</h3>
                {provider.ready ? (
                  <span className="badge badge-green">keys set</span>
                ) : (
                  <span className="badge badge-gray-light">keys not set</span>
                )}
              </div>
              <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-2">Scopes: {provider.scopes}</p>
              {provider.ready ? (
                <a
                  href={`/api/accounts/${provider.id}/start?brandId=${brand.id}`}
                  className="btn btn-primary btn-sm dark:hover:btn-white mt-4">
                  <span>Connect {provider.label}</span>
                </a>
              ) : (
                <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 mt-4">
                  Set {provider.env} on the server to turn this on. Until then, publishing stays a manual handoff.
                </p>
              )}
            </div>
          ))}
        </div>
        {base ? (
          <div className="border-stroke-2 dark:border-stroke-6 mt-5 space-y-1 border-t pt-4">
            <p className="text-tagline-2 text-secondary dark:text-accent font-medium">Callback URLs for the app settings</p>
            <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 break-all">
              X: {base}/api/accounts/x/callback
            </p>
            <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 break-all">
              LinkedIn: {base}/api/accounts/linkedin/callback
            </p>
          </div>
        ) : null}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Connected accounts</h2>
        {accounts.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
            No account yet. Connect X or LinkedIn above, or save a token by hand below.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {accounts.map((account) => (
              <li key={account.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-gray-light">{account.platform === 'x' ? 'X' : 'LinkedIn'}</span>
                  <span className={statusTone[account.status] ?? 'badge badge-gray-light'}>
                    {account.status.replace('_', ' ')}
                  </span>
                  {account.paused ? <span className="badge badge-yellow">paused</span> : null}
                  <span className="text-tagline-2 text-secondary dark:text-accent font-medium">
                    {account.handle ? `@${account.handle}` : 'No handle'}
                  </span>
                </div>
                {account.last_error ? (
                  <p className="bg-ns-yellow/40 text-secondary mt-2 rounded-xl px-3 py-2 text-sm">
                    Last error: {account.last_error}
                  </p>
                ) : null}
                {account.last_checked_at ? (
                  <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-2">
                    Last checked {new Date(account.last_checked_at).toLocaleString('en-GB')}
                  </p>
                ) : null}
                {account.status === 'needs_reconnect' ? (
                  <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-2">
                    Reconnect: press Connect {account.platform === 'x' ? 'X' : 'LinkedIn'} above, or save a new token
                    below. The old token was removed.
                  </p>
                ) : null}
                <AccountActions brandId={brand.id} accountId={account.id} paused={account.paused} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 max-w-[720px] rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Advanced: save a token by hand</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
          Use this only when OAuth is not available. A saved token needs CREDENTIAL_ENCRYPTION_KEY on the server. If
          the key is missing, Persona refuses to store the token in plain text.
        </p>
        <ConnectAccountForm brandId={brand.id} />
      </section>
    </div>
  );
}
