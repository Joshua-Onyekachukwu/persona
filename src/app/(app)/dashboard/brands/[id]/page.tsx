import { markNoticesRead } from '@/app/(app)/dashboard/brands/[id]/actions';
import { listNotifications } from '@/lib/agent/notifications';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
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
    body: 'Set one goal, two audience segments and the cadence you can keep. Every save keeps the old version.',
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
    body: 'Drafts, versions and the approval record. An approved post publishes through the connected account, or becomes a manual handoff.',
    action: 'Open content',
    href: 'content',
  },
  {
    title: 'Calendar',
    body: 'Place a draft on a date. When it is due, Persona runs the checks and asks for approval on time.',
    action: 'Open calendar',
    href: 'calendar',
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
    title: 'Opportunities',
    body: 'Talks, collaborations and roles with a source link and a reason. You decide what to pursue.',
    action: 'Open opportunities',
    href: 'opportunities',
  },
  {
    title: 'Reports',
    body: 'The daily line, the weekly review and the monthly strategy check, built from saved rows.',
    action: 'Open reports',
    href: 'reports',
  },
  {
    title: 'Autonomy',
    body: 'Set the mode, each permission and the limits. Every automatic action points at the rule that allowed it.',
    action: 'Open autonomy',
    href: 'autonomy',
  },
  {
    title: 'Accounts',
    body: 'Connect X or LinkedIn with OAuth. Tokens are encrypted on the server and never shown in the browser.',
    action: 'Open accounts',
    href: 'accounts',
  },
  {
    title: 'Activity',
    body: 'Every plan run, approval request, decision, handoff and audit row, newest first.',
    action: 'Open activity',
    href: 'activity',
  },
  {
    title: 'Settings',
    body: 'Timezone, quiet hours, data export and brand deletion.',
    action: 'Open settings',
    href: 'settings',
  },
];

type ChecklistStep = { label: string; done: boolean; href: string; action: string };

export default async function BrandPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!data) {
    notFound();
  }
  const brand = data as Brand;
  const db = supabase as unknown as Db;

  const [
    capabilities,
    profile,
    sources,
    claims,
    memory,
    strategy,
    goals,
    plans,
    drafts,
    accounts,
    settings,
    notices,
  ] = await Promise.all([
    supabase
      .from('platform_capabilities')
      .select('platform, action, availability, notes')
      .order('platform', { ascending: true }),
    supabase.from('professional_profiles').select('summary').eq('brand_id', brand.id).maybeSingle(),
    supabase.from('profile_sources').select('id', { count: 'exact', head: true }).eq('brand_id', brand.id),
    supabase
      .from('profile_claims')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brand.id)
      .eq('status', 'accepted'),
    supabase
      .from('memory_items')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brand.id)
      .eq('status', 'active'),
    supabase.from('brand_strategies').select('positioning, pillars').eq('brand_id', brand.id).maybeSingle(),
    supabase
      .from('user_goals')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brand.id)
      .eq('status', 'active'),
    supabase.from('weekly_plans').select('id', { count: 'exact', head: true }).eq('brand_id', brand.id),
    supabase.from('content_items').select('id', { count: 'exact', head: true }).eq('brand_id', brand.id),
    supabase
      .from('connected_accounts')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brand.id)
      .eq('status', 'active'),
    supabase.from('brand_settings').select('mode').eq('brand_id', brand.id).maybeSingle(),
    listNotifications(db, brand.id, 5),
  ]);

  const limits = (capabilities.data ?? []) as PlatformCapability[];
  const pillars = ((strategy.data?.pillars as string[] | undefined) ?? []).filter(Boolean);

  const steps: ChecklistStep[] = [
    {
      label: 'Write a profile summary',
      done: Boolean(profile.data?.summary),
      href: 'profile',
      action: 'Open profile',
    },
    { label: 'Add one source', done: (sources.count ?? 0) > 0, href: 'profile', action: 'Add a source' },
    {
      label: 'Accept one claim with a source',
      done: (claims.count ?? 0) > 0,
      href: 'profile',
      action: 'Review claims',
    },
    { label: 'Save one memory row', done: (memory.count ?? 0) > 0, href: 'memory', action: 'Add memory' },
    {
      label: 'Set a positioning line or a pillar',
      done: Boolean(strategy.data?.positioning) || pillars.length > 0,
      href: 'strategy',
      action: 'Open strategy',
    },
    { label: 'Add an active goal', done: (goals.count ?? 0) > 0, href: 'strategy', action: 'Add a goal' },
    { label: 'Build a weekly plan', done: (plans.count ?? 0) > 0, href: 'plan', action: 'Build the plan' },
    { label: 'Write one draft', done: (drafts.count ?? 0) > 0, href: 'content/new', action: 'Write a draft' },
    {
      label: 'Connect an account',
      done: (accounts.count ?? 0) > 0,
      href: 'accounts',
      action: 'Open accounts',
    },
    {
      label: 'Choose the autonomy mode',
      done: Boolean(settings.data?.mode),
      href: 'autonomy',
      action: 'Open autonomy',
    },
  ];
  const nextStep = steps.find((step) => !step.done);
  const doneCount = steps.filter((step) => step.done).length;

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

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-heading-6">Onboarding</h2>
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-1">
              {doneCount} of {steps.length} steps done. Each step reads a saved row; nothing is marked done by hand.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/brands/${brand.id}/onboarding`}
              className="btn btn-white btn-sm dark:btn-transparent">
              <span>Fill profile with AI</span>
            </Link>
            {nextStep ? (
              <Link href={`/dashboard/brands/${brand.id}/${nextStep.href}`} className="btn btn-primary btn-sm dark:hover:btn-white">
                <span>Next: {nextStep.label}</span>
              </Link>
            ) : (
              <span className="badge badge-green">Every step is done</span>
            )}
          </div>
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-3">
              <span
                className={
                  step.done
                    ? 'bg-ns-green text-secondary flex size-5 shrink-0 items-center justify-center rounded-full text-xs'
                    : 'border-stroke-2 dark:border-stroke-6 text-secondary/40 dark:text-accent/40 flex size-5 shrink-0 items-center justify-center rounded-full border text-xs'
                }>
                {step.done ? '✓' : '·'}
              </span>
              <span className="text-tagline-2 text-secondary/70 dark:text-accent/70">{step.label}</span>
            </li>
          ))}
        </ul>
      </section>

      {notices.length > 0 ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-heading-6">Notices</h2>
            {notices.some((notice) => !notice.read_at) ? (
              <form action={markNoticesRead}>
                <input type="hidden" name="brandId" value={brand.id} />
                <button type="submit" className="text-tagline-2 text-secondary/50 dark:text-accent/50">
                  Mark all as read
                </button>
              </form>
            ) : null}
          </div>
          <ul className="mt-4 space-y-3">
            {notices.map((notice) => (
              <li key={notice.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={notice.read_at ? 'badge badge-gray-light' : 'badge badge-yellow'}>
                    {notice.kind}
                  </span>
                  <span className="text-tagline-2 text-secondary dark:text-accent font-medium">{notice.title}</span>
                  <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                    {new Date(notice.created_at).toLocaleString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {notice.body ? (
                  <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-1">{notice.body}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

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
