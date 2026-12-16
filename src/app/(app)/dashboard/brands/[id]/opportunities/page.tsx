import { OpportunityForm, OpportunityStatusForm } from '@/components/dashboard/opportunity-forms';
import { listOpportunities } from '@/lib/agent/research';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Opportunities — Persona'),
};

export default async function OpportunitiesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const opportunities = await listOpportunities(supabase as unknown as Db, brand.id);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Opportunities</h1>
        <p className="mt-2 max-w-[680px]">
          Talks, collaborations, threads and roles worth a look. Every row keeps its source link and the reason it fits.
          Nothing is sent or claimed without you.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 h-fit rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">Add an opportunity</h2>
          <OpportunityForm brandId={brand.id} />
        </section>

        <section className="space-y-3">
          <h2 className="text-heading-5">{opportunities.length} saved</h2>
          {opportunities.length === 0 ? (
            <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border border-dashed bg-white p-8">
              <h2 className="text-heading-6">No opportunity yet</h2>
              <p className="mt-2 max-w-[560px]">
                Save one from Research when a topic watch turns up a fit. Each one needs a source link and a reason.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {opportunities.map((row) => (
                <li key={row.id} className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-primary">{row.status}</span>
                    {row.pillar ? <span className="badge badge-gray-light">{row.pillar}</span> : null}
                  </div>
                  <p className="text-tagline-1 text-secondary dark:text-accent mt-2 font-medium">{row.title}</p>
                  {row.reason ? (
                    <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-1">{row.reason}</p>
                  ) : null}
                  {row.source_url ? (
                    <a
                      href={row.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-tagline-2 text-primary-500 mt-2 inline-block">
                      Open the source →
                    </a>
                  ) : null}
                  <OpportunityStatusForm brandId={brand.id} opportunityId={row.id} status={row.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
