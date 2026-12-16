import { AccountActions, ConnectAccountForm } from '@/components/dashboard/account-forms';
import { listAccounts } from '@/lib/integrations/token-vault';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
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

export default async function AccountsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const accounts = await listAccounts(supabase as unknown as Db, brand.id);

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
          One account per platform and handle. The access token is encrypted with AES-256-GCM on the server. It is
          never shown in the browser, a page or a log. OAuth sign-in for X and LinkedIn is not connected yet; this form
          saves a token you already have.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Connected accounts</h2>
        {accounts.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
            No account yet. X and LinkedIn apps are waiting for owner approval, so publishing stays a manual handoff.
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
                    Reconnect: save the account again with a new token below. The old token was removed.
                  </p>
                ) : null}
                <AccountActions brandId={brand.id} accountId={account.id} paused={account.paused} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 max-w-[720px] rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Save or reconnect an account</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
          A saved token needs CREDENTIAL_ENCRYPTION_KEY on the server. If the key is missing, Persona refuses to store
          the token in plain text.
        </p>
        <ConnectAccountForm brandId={brand.id} />
      </section>
    </div>
  );
}
