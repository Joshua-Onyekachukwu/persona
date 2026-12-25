import { scheduleDraft } from '@/app/(app)/dashboard/brands/[id]/content/actions';
import { RunDueForm } from '@/components/dashboard/calendar-forms';
import { listScheduledContent } from '@/lib/agent/calendar';
import { getSettings } from '@/lib/agent/autonomy';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Calendar — Persona'),
};

const statusTone: Record<string, string> = {
  draft: 'badge badge-gray-light',
  in_review: 'badge badge-yellow',
  approved: 'badge badge-green',
  handoff: 'badge badge-cyan',
  published: 'badge badge-green',
};

export default async function CalendarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const db = supabase as unknown as Db;

  const [items, settings] = await Promise.all([listScheduledContent(db, brand.id), getSettings(db, brand.id)]);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Calendar</h1>
        <p className="mt-2 max-w-[720px]">
          Scheduled drafts for {settings.timezone}. When a draft is due, Persona runs the checks, applies the permission
          gate, and either publishes through the connected account or asks for your approval on time. Without an app
          key or an active account, the draft waits for a copy and a handoff.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Due now</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4 max-w-[640px]">
          Runs the same check as the hourly job. A draft with a failed check stops and is named in Activity.
        </p>
        <RunDueForm brandId={brand.id} />
      </section>

      <section className="space-y-3">
        <h2 className="text-heading-5">{items.length} scheduled draft(s)</h2>
        {items.length === 0 ? (
          <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border border-dashed bg-white p-8">
            <h2 className="text-heading-6">Nothing on the calendar</h2>
            <p className="mt-2 max-w-[600px]">
              Open a draft and set a date and time. You can also schedule from there later.
            </p>
            <Link href={`/dashboard/brands/${brand.id}/content`} className="text-tagline-2 text-primary-500 mt-4 inline-block">
              Open content →
            </Link>
          </section>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="badge badge-primary">
                    {new Date(item.scheduled_for).toLocaleString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: settings.timezone,
                    })}
                  </span>
                  <span className="bg-ns-cyan-light text-secondary text-tagline-3 rounded-full px-3 py-1">
                    {item.platform === 'x' ? 'X' : 'LinkedIn'}
                  </span>
                  <span className={statusTone[item.status] ?? 'badge badge-gray-light'}>{item.status.replace('_', ' ')}</span>
                  {item.kind !== 'post' ? <span className="badge badge-gray-light">{item.kind}</span> : null}
                </div>
                <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-3 line-clamp-2">{item.body}</p>
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <form action={scheduleDraft} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="brandId" value={brand.id} />
                    <input type="hidden" name="contentId" value={item.id} />
                    <div className="space-y-1">
                      <label htmlFor={`when-${item.id}`} className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                        New time (UTC)
                      </label>
                      <input
                        id={`when-${item.id}`}
                        name="scheduledFor"
                        type="datetime-local"
                        defaultValue={new Date(item.scheduled_for).toISOString().slice(0, 16)}
                        className="auth-form-input !w-auto !py-2 text-sm"
                      />
                    </div>
                    <button type="submit" className="btn btn-white btn-sm dark:btn-transparent">
                      <span>Reschedule</span>
                    </button>
                  </form>
                  <form action={scheduleDraft}>
                    <input type="hidden" name="brandId" value={brand.id} />
                    <input type="hidden" name="contentId" value={item.id} />
                    <button type="submit" className="text-tagline-2 text-secondary/50 dark:text-accent/50">
                      Remove from calendar
                    </button>
                  </form>
                  <Link
                    href={`/dashboard/brands/${brand.id}/content/${item.id}`}
                    className="text-tagline-2 text-primary-500">
                    Open draft →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
