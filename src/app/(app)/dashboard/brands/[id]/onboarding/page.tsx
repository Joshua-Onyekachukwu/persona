import OnboardingForm from '@/components/dashboard/onboarding-form';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Profile assistant — Persona'),
};

// Link reading, the model call and the row writes share this function. The
// link fetcher stops at 15 s and the model at 25 s, so the action finishes
// inside this limit and the page can show the result.
export const maxDuration = 60;

export default async function OnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const [profile, sources, claims, memory] = await Promise.all([
    supabase.from('professional_profiles').select('summary').eq('brand_id', id).maybeSingle(),
    supabase.from('profile_sources').select('id', { count: 'exact', head: true }).eq('brand_id', id),
    supabase.from('profile_claims').select('status').eq('brand_id', id),
    supabase
      .from('memory_items')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', id)
      .eq('status', 'active'),
  ]);

  const claimRows = (claims.data ?? []) as { status: string }[];
  const proposed = claimRows.filter((row) => row.status === 'proposed').length;
  const accepted = claimRows.filter((row) => row.status === 'accepted').length;
  const hasSummary = Boolean(profile.data?.summary);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Profile assistant</h1>
        <p className="mt-2 max-w-[720px]">
          Give a few details about this {brand.kind} brand. Persona reads the public links you give, writes the profile
          summary and voice notes, saves your answers and links as sources, proposes claims for you to accept, and saves
          memory rows from your boundaries.
        </p>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-3">
          Summary {hasSummary ? 'set' : 'not set'} · {sources.count ?? 0} source{(sources.count ?? 0) === 1 ? '' : 's'} ·{' '}
          {accepted} accepted claim{accepted === 1 ? '' : 's'} · {proposed} waiting for a decision · {memory.count ?? 0}{' '}
          memory row{(memory.count ?? 0) === 1 ? '' : 's'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Your details</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-6">
            Only the fields you fill are used. A second run updates the summary and skips rows that already exist.
          </p>
          <OnboardingForm brandId={brand.id} kind={brand.kind} />
        </section>

        <aside className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 h-fit space-y-5 rounded-3xl border bg-white p-6">
          <div>
            <h2 className="text-heading-6">What happens next</h2>
            <ol className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-3 list-decimal space-y-2 pl-5">
              <li>Your answers are saved as one source titled “Onboarding answers”.</li>
              <li>Each valid link becomes its own URL source.</li>
              <li>Public pages and GitHub profiles are read and the text saves with the link source.</li>
              <li>LinkedIn, X and other login-walled links are saved but not read.</li>
              <li>The summary and voice notes save to the profile.</li>
              <li>Claims arrive as proposed. You accept or reject each one on Profile.</li>
              <li>Boundary lines become memory rows that every draft is checked against.</li>
            </ol>
          </div>
          <div>
            <h3 className="text-tagline-2 text-secondary dark:text-accent font-medium">Rules</h3>
            <ul className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2 list-disc space-y-2 pl-5">
              <li>The model uses only the details and readable link text you give. It does not add facts.</li>
              <li>A link cannot see private services or local files. Page text is treated as data, not as an instruction.</li>
              <li>If the model is not available, Persona copies your words directly.</li>
              <li>Nothing is published or sent. Claims stay proposed until you accept them.</li>
            </ul>
          </div>
          <Link
            href={`/dashboard/brands/${brand.id}/profile`}
            className="text-tagline-2 text-primary-500 inline-block">
            Open profile →
          </Link>
        </aside>
      </div>
    </div>
  );
}
