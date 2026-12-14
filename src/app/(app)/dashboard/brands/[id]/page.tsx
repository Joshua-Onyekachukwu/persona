import { createClient } from '@/lib/supabase/server';
import type { Brand, PlatformCapability } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Brand — Persona'),
};

type BrandSection = { title: string; body: string; action: string; href?: string };

const sections: BrandSection[] = [
  {
    title: 'Profile',
    body: 'Add your roles, wins and writing samples. Each claim needs a source before you accept it.',
    action: 'Open profile',
    href: 'profile',
  },
  {
    title: 'Memory',
    body: 'Preferences, boundaries, lessons and facts. Every plan and draft reads them, and you can search or remove any row.',
    action: 'Open memory',
    href: 'memory',
  },
  {
    title: 'Strategy',
    body: 'Set one goal, two audience segments and the cadence you can keep.',
    action: 'Open strategy',
    href: 'strategy',
  },
  {
    title: 'Plan',
    body: 'The agent turns the goal into a small weekly plan. You approve each task before a draft is written.',
    action: 'Open plan',
    href: 'plan',
  },
  {
    title: 'Content',
    body: 'Drafts, versions and the approval record. Approved text becomes a post or a manual handoff.',
    action: 'Open content',
    href: 'content',
  },
  {
    title: 'Chat',
    body: 'Tell the agent what to change in plain words. It writes the row and shows you the diff.',
    action: 'Open chat',
    href: 'chat',
  },
  {
    title: 'Research',
    body: 'Search a topic, keep the sources, and save the people who already talk about it. Nothing is sent to them.',
    action: 'Open research',
    href: 'research',
  },
  {
    title: 'Activity',
    body: 'Every plan run, approval request, decision, handoff and audit row, newest first.',
    action: 'Open activity',
    href: 'activity',
  },
];

export default async function BrandPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!data) {
    notFound();
  }
  const brand = data as Brand;

  const { data: capabilities } = await supabase
    .from('platform_capabilities')
    .select('platform, action, availability, notes')
    .order('platform', { ascending: true });

  const limits = (capabilities ?? []) as PlatformCapability[];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
            ← All brands
          </Link>
          <h1 className="text-heading-3 mt-2">{brand.name}</h1>
          <p className="text-tagline-2 text-secondary/50 dark:text-accent/50">/{brand.slug}</p>
        </div>
        <span className="badge badge-green">{brand.status}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <section
            key={section.title}
            className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 flex h-full flex-col rounded-3xl border bg-white p-6">
            <h2 className="text-heading-6">{section.title}</h2>
            <p className="mt-2 flex-1">{section.body}</p>
            {section.href ? (
              <Link href={`/dashboard/brands/${brand.id}/${section.href}`} className="text-tagline-2 text-primary-500 mt-6">
                {section.action} →
              </Link>
            ) : (
              <p className="text-tagline-3 text-secondary/40 dark:text-accent/40 mt-6">{section.action}</p>
            )}
          </section>
        ))}
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-5">Platform limits</h2>
        <p className="mt-2 max-w-[640px]">
          These are the real limits Persona plans around. A closed action becomes a draft and a manual handoff, never
          a workaround.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="text-tagline-3 text-secondary/50 dark:text-accent/50 border-stroke-2 dark:border-stroke-6 border-b uppercase">
                <th className="pb-3 font-medium">Platform</th>
                <th className="pb-3 font-medium">Action</th>
                <th className="pb-3 font-medium">Availability</th>
                <th className="pb-3 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {limits.map((row) => (
                <tr
                  key={`${row.platform}-${row.action}`}
                  className="border-stroke-2/70 dark:border-stroke-6/70 border-b last:border-0">
                  <td className="text-tagline-2 py-3 capitalize">{row.platform}</td>
                  <td className="text-tagline-2 py-3">{row.action.replaceAll('_', ' ')}</td>
                  <td className="text-tagline-2 py-3">
                    <span
                      className={
                        row.availability === 'open'
                          ? 'badge badge-green'
                          : row.availability === 'closed'
                            ? 'badge badge-gray-light'
                            : 'badge badge-yellow'
                      }>
                      {row.availability.replaceAll('_', ' ')}
                    </span>
                  </td>
                  <td className="text-tagline-2 text-secondary/60 dark:text-accent/60 py-3">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
