import { site } from '@/config/site';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  ...generateMetadata('Terms — Persona'),
};

export default function TermsPage() {
  return (
    <main className="main-container px-5 pt-[140px] pb-20">
      <div className="mx-auto max-w-[760px] space-y-6">
        <h1 className="text-heading-3">Terms of use</h1>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">Last updated: 15 December 2026.</p>

        <section className="space-y-3">
          <h2 className="text-heading-6">What Persona is</h2>
          <p>
            Persona is an open-source project. It helps one person plan and prepare social posts for their own brand.
            It does not promise growth, reach or income.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Your account</h2>
          <p>
            You need an email address to sign in. Keep your password private. You are responsible for what you approve
            and publish.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Your content</h2>
          <p>
            You keep the rights to your text and your data. You give Persona permission to store and process that data
            so the product can work.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Platform rules</h2>
          <p>
            You must follow the rules of X, LinkedIn and any other platform you use. Persona does not work around a
            platform limit, a rate limit or an approval step.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Approval</h2>
          <p>
            A public action needs your permission. Persona can prepare a draft, a reply or a message, but it does not
            publish or send without the permission you set.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">No warranty</h2>
          <p>
            The service runs as it is. It may stop, change or lose a connection. Do not use it as your only copy of
            important text. Export your data from Settings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Ending use</h2>
          <p>
            You can delete a brand in Settings at any time. That removes its rows. You can also stop using the service
            and ask for account removal through the project page.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-6">Contact</h2>
          <p>
            Questions go to the project page:{' '}
            <a href={site.github} target="_blank" rel="noreferrer" className="text-primary-500">
              github.com/Joshua-Onyekachukwu/persona
            </a>
            .
          </p>
        </section>

        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
          Read the <Link href="/privacy" className="text-primary-500">privacy page</Link> and the{' '}
          <Link href="/data-deletion" className="text-primary-500">data deletion page</Link>.
        </p>
      </div>
    </main>
  );
}
