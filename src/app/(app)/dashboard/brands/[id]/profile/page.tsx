import { decideClaim } from '@/app/(app)/dashboard/brands/[id]/actions';
import ClaimForm from '@/components/dashboard/ClaimForm';
import ProfileSummaryForm from '@/components/dashboard/ProfileSummaryForm';
import SourceForm from '@/components/dashboard/SourceForm';
import { createClient } from '@/lib/supabase/server';
import type { Brand, ProfessionalProfile, ProfileClaim, ProfileSource } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Profile — Persona'),
};

function sourceLabel(source: ProfileSource) {
  return source.title || source.url || (source.raw_text ? source.raw_text.slice(0, 60) : 'Source');
}

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const [{ data: profileData }, { data: sourceData }, { data: claimData }] = await Promise.all([
    supabase.from('professional_profiles').select('*').eq('brand_id', id).maybeSingle(),
    supabase.from('profile_sources').select('*').eq('brand_id', id).order('created_at', { ascending: false }),
    supabase.from('profile_claims').select('*').eq('brand_id', id).order('created_at', { ascending: false }),
  ]);

  const profile = (profileData ?? null) as ProfessionalProfile | null;
  const sources = (sourceData ?? []) as ProfileSource[];
  const claims = (claimData ?? []) as ProfileClaim[];
  const sourceById = new Map(sources.map((source) => [source.id, sourceLabel(source)]));

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/brands/${brand.id}`}
            className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
            ← {brand.name}
          </Link>
          <h1 className="text-heading-3 mt-2">Profile</h1>
          <p className="mt-2 max-w-[680px]">
            Write the summary in your own words. Add sources. Then turn each fact into a claim and accept it. The agent
            reads accepted claims only.
          </p>
        </div>
        <Link
          href={`/dashboard/brands/${brand.id}/onboarding`}
          className="btn btn-white btn-sm dark:btn-transparent">
          <span>Fill profile with AI</span>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">Your words</h2>
          <ProfileSummaryForm
            brandId={brand.id}
            summary={profile?.summary ?? ''}
            voiceNotes={profile?.voice_notes ?? ''}
          />
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Sources</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
            {sources.length} source{sources.length === 1 ? '' : 's'}
          </p>
          <SourceForm brandId={brand.id} />
          {sources.length > 0 ? (
            <ul className="border-stroke-2 dark:border-stroke-6 mt-6 space-y-3 border-t pt-4">
              {sources.map((source) => (
                <li key={source.id} className="text-tagline-2 flex items-start justify-between gap-3">
                  <span className="text-secondary dark:text-accent">{sourceLabel(source)}</span>
                  <span className="badge badge-gray-light shrink-0">{source.kind}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Claims</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-6">
          {claims.length} claim{claims.length === 1 ? '' : 's'}. An accepted claim needs a source.
        </p>

        <div className="grid gap-8 lg:grid-cols-2">
          <ClaimForm
            brandId={brand.id}
            sources={sources.map((source) => ({ id: source.id, label: sourceLabel(source) }))}
          />

          <div>
            {claims.length === 0 ? (
              <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No claims yet.</p>
            ) : (
              <ul className="space-y-3">
                {claims.map((claim) => (
                  <li
                    key={claim.id}
                    className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-3">
                    <p className="text-tagline-2 text-secondary dark:text-accent">{claim.claim}</p>
                    <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-2">
                      {claim.category} · {claim.source_id ? sourceById.get(claim.source_id) ?? 'Source removed' : 'No source'}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={
                          claim.status === 'accepted'
                            ? 'badge badge-green'
                            : claim.status === 'rejected'
                              ? 'badge badge-gray-light'
                              : 'badge badge-yellow'
                        }>
                        {claim.status}
                      </span>
                      {claim.status === 'proposed' ? (
                        <form action={decideClaim} className="flex gap-2">
                          <input type="hidden" name="claimId" value={claim.id} />
                          <input type="hidden" name="brandId" value={brand.id} />
                          <button
                            type="submit"
                            name="decision"
                            value="accepted"
                            className="btn btn-primary btn-sm">
                            <span>Accept</span>
                          </button>
                          <button
                            type="submit"
                            name="decision"
                            value="rejected"
                            className="btn btn-white btn-sm dark:btn-transparent">
                            <span>Reject</span>
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
