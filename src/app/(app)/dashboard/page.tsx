import CreateBrandForm from '@/components/dashboard/CreateBrandForm';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  ...generateMetadata('Dashboard — Persona'),
};

const kindLabel: Record<Brand['kind'], string> = {
  personal: 'Personal',
  company: 'Company',
  community: 'Community',
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from('brands').select('*').order('created_at', { ascending: true });
  const brands = (data ?? []) as Brand[];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-heading-3">Your brands</h1>
        <p className="mt-2 max-w-[620px]">
          A brand is one professional identity. Start with one. Add another when you need a separate voice, audience
          and history.
        </p>
      </div>

      {error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-2xl px-5 py-4 text-sm">
          Could not load brands: {error.message}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {brands.length === 0 ? (
            <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border border-dashed bg-white p-8">
              <h2 className="text-heading-6">No brand yet</h2>
              <p className="mt-2">
                Create your first brand to start the profile intake. Nothing is public at this stage.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {brands.map((brand) => (
                <li key={brand.id}>
                  <Link
                    href={`/dashboard/brands/${brand.id}`}
                    className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 hover:border-primary-300 block h-full rounded-3xl border bg-white p-6 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-heading-5">{brand.name}</h2>
                      <span className="badge badge-gray-light shrink-0">{kindLabel[brand.kind]}</span>
                    </div>
                    <p className="text-tagline-2 text-secondary/50 dark:text-accent/50 mt-3">
                      /{brand.slug} · created {new Date(brand.created_at).toLocaleDateString()}
                    </p>
                    <p className="text-tagline-2 text-primary-500 mt-4">Open brand</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 h-fit rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">New brand</h2>
          <CreateBrandForm />
        </aside>
      </div>
    </div>
  );
}
