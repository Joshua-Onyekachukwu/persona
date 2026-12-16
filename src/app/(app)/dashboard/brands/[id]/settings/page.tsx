import { DeleteBrandForm, SettingsForm } from '@/components/dashboard/settings-forms';
import { getSettings } from '@/lib/agent/autonomy';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Settings — Persona'),
};

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const settings = await getSettings(supabase as unknown as Db, brand.id);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Settings</h1>
        <p className="mt-2 max-w-[680px]">
          Your timezone sets the daily line and the weekly review. Quiet hours hold automatic actions. Your data stays
          yours: export it, or remove it.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 max-w-[720px] rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-4">Time and mail</h2>
        <SettingsForm
          brandId={brand.id}
          timezone={settings.timezone}
          quietHours={settings.quiet_hours}
          quietStart={settings.quiet_start}
          quietEnd={settings.quiet_end}
          weeklyMail={settings.weekly_mail}
        />
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 max-w-[720px] rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Export your data</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
          Download every row for this brand as one JSON file. Account tokens are not included.
        </p>
        <a
          href={`/api/brands/${brand.id}/export`}
          className="btn btn-white btn-md dark:btn-transparent">
          <span>Download the JSON file</span>
        </a>
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 rounded-3xl border bg-white p-6 dark:bg-background-6 max-w-[720px]">
        <h2 className="text-heading-6 mb-1">Delete this brand</h2>
        <DeleteBrandForm brandId={brand.id} brandName={brand.name} />
      </section>
    </div>
  );
}
