import { site } from '@/config/site';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  ...generateMetadata('Privacy — Persona'),
};

export default function PrivacyPage() {
  return (
    <main className="main-container px-5 pt-[140px] pb-20">
      <div className="mx-auto max-w-[760px] space-y-6">
        <h1 className="text-heading-3">Privacy</h1>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">Last updated: 15 December 2026.</p>

        <section className="space-y-3">
          <h2 className="text-heading-6">What we store</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your email address and a hashed password, through Supabase Auth.</li>
            <li>The brand data you add: profile, sources, claims, memory, strategy, plans, drafts, people, reports.</li>
            <li>Connected account handles and scopes. Access tokens are encrypted with AES-256-GCM.</li>
            <li>Audit rows for approvals, permission changes and automatic actions.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Why we store it</h2>
          <p>
            The data is used to plan the week, write drafts, run the checks, show the reports and keep an audit trail.
            We do not sell it, and we do not use it for advertising.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Who processes it</h2>
          <p>
            The project uses Supabase for the database and sign-in, Vercel for hosting, Trigger.dev for background jobs,
            OpenRouter for model calls and Tavily for web search. Each service receives only the data its job needs. A
            model call sends the saved facts and the task, not your password or your access token.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Cookies</h2>
          <p>
            Persona sets a session cookie so you stay signed in. The project does not use an advertising cookie.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">How long we keep it</h2>
          <p>
            The data stays until you delete the brand or ask for account removal. A deleted brand removes its rows
            through the database links. A backup copy can exist for a short time after a deletion.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Your rights</h2>
          <p>
            You can export every row for a brand as JSON in Settings. You can delete a brand in Settings. For account
            removal or a correction, use the project page:{' '}
            <a href={site.github} target="_blank" rel="noreferrer" className="text-primary-500">
              github.com/Joshua-Onyekachukwu/persona
            </a>
            .
          </p>
        </section>

        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
          Read the <Link href="/terms" className="text-primary-500">terms</Link> and the{' '}
          <Link href="/data-deletion" className="text-primary-500">data deletion page</Link>.
        </p>
      </div>
    </main>
  );
}
