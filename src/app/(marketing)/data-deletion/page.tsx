import { site } from '@/config/site';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  ...generateMetadata('Data deletion — Persona'),
};

export default function DataDeletionPage() {
  return (
    <main className="main-container px-5 pt-[140px] pb-20">
      <div className="mx-auto max-w-[760px] space-y-6">
        <h1 className="text-heading-3">Delete your data</h1>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">Last updated: 15 December 2026.</p>

        <section className="space-y-3">
          <h2 className="text-heading-6">Delete one brand</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Sign in and open the brand.</li>
            <li>Open Settings.</li>
            <li>Type DELETE in the box and press the delete button.</li>
          </ol>
          <p>
            This removes the brand and every row that belongs to it: profile, sources, claims, memory, strategy
            versions, plans, drafts, people, relationships, opportunities, reports, metrics, queue jobs, settings,
            permissions and connected accounts. It cannot be undone.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Export first</h2>
          <p>
            Settings has a JSON export. Download it before you delete a brand if you want to keep the text.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Delete your account</h2>
          <p>
            Account removal also removes the sign-in record. Use the project page to ask for it:{' '}
            <a href={site.github} target="_blank" rel="noreferrer" className="text-primary-500">
              github.com/Joshua-Onyekachukwu/persona
            </a>
            . Include the email address you signed up with. Do not send a password.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">What can remain</h2>
          <p>
            A database backup can hold a copy for a short time after a deletion. Hosting and job logs can hold a request
            time and an error message, but not a token or a password. The audit row for a brand deletion keeps no link
            to the brand.
          </p>
        </section>

        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
          Read the <Link href="/privacy" className="text-primary-500">privacy page</Link> and the{' '}
          <Link href="/terms" className="text-primary-500">terms</Link>.
        </p>
      </div>
    </main>
  );
}
