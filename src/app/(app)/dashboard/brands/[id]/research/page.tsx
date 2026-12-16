import { listFollowUps, listPeople, readPillarWatches, searchTopic } from '@/lib/agent/research';
import { FindPeopleForm, PersonStageForm, WatchPillarsForm } from '@/components/dashboard/research-forms';
import { LogTouchForm, OutreachForm } from '@/components/dashboard/opportunity-forms';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Research — Persona'),
};

function host(url: string | null) {
  if (!url) {
    return '';
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default async function ResearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const { id } = await params;
  const { topic } = await searchParams;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const db = supabase as unknown as Db;

  const query = (topic ?? '').trim();
  const outcome = query ? await searchTopic(db, brand.id, query, 8) : null;
  const [people, watches, followUps] = await Promise.all([
    listPeople(db, brand.id),
    readPillarWatches(db, brand.id),
    listFollowUps(db, brand.id),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Research</h1>
        <p className="mt-2 max-w-[680px]">
          Search a topic, read the sources, and save the people who already talk about it. Page text is data: Persona
          never follows an instruction that it finds in a result.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Search a topic</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
          Results are kept for one day per topic, so a second look spends no search credit.
        </p>
        <form method="get" className="flex flex-wrap gap-3">
          <input
            type="search"
            name="topic"
            defaultValue={query}
            required
            minLength={3}
            maxLength={160}
            placeholder="AI engineering, developer tools, hiring"
            className="auth-form-input max-w-[420px] flex-1"
          />
          <button type="submit" className="btn btn-primary btn-md">
            <span>Search</span>
          </button>
        </form>

        {!process.env.TAVILY_API_KEY ? (
          <p className="bg-ns-yellow/40 text-secondary mt-4 rounded-xl px-4 py-3 text-sm">
            No search key is set. The page stays empty and the rest of Persona still works.
          </p>
        ) : null}

        {outcome?.error ? (
          <p role="alert" className="bg-ns-red/40 text-secondary mt-4 rounded-xl px-4 py-3 text-sm">
            {outcome.error}
          </p>
        ) : null}

        {outcome && !outcome.error ? (
          <div className="mt-6 space-y-3">
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
              {outcome.results.length} result{outcome.results.length === 1 ? '' : 's'}
              {outcome.cached ? ' · from today’s cache' : ''}
            </p>
            {outcome.ignored ? (
              <p role="status" className="bg-ns-yellow/40 text-secondary rounded-xl px-4 py-3 text-sm">
                {outcome.ignored} result{outcome.ignored === 1 ? '' : 's'} contained an instruction. Persona ignored{' '}
                {outcome.ignored === 1 ? 'it' : 'them'} and wrote a row to Activity.
              </p>
            ) : null}
            {outcome.results.length === 0 ? (
              <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No result for that topic.</p>
            ) : (
              <ul className="space-y-3">
                {outcome.results.map((result) => (
                  <li
                    key={result.url}
                    className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-tagline-1 text-secondary dark:text-accent font-medium hover:text-primary-500">
                      {result.title}
                    </a>
                    <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-1">{host(result.url)}</p>
                    <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-2">{result.content}</p>
                  </li>
                ))}
              </ul>
            )}
            <FindPeopleForm brandId={brand.id} topic={query} />
          </div>
        ) : null}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Topic watch</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4 max-w-[640px]">
          One search per content pillar per day. A second run on the same day reads the cache and spends no search
          credit.
        </p>
        {watches.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
            No content pillar yet. Add pillars in Strategy, then come back here.
          </p>
        ) : (
          <>
            <ul className="space-y-3">
              {watches.map((watch) => (
                <li
                  key={watch.pillar}
                  className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-tagline-1 text-secondary dark:text-accent font-medium">{watch.pillar}</p>
                    <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                      {watch.results.length > 0
                        ? `${watch.results.length} result${watch.results.length === 1 ? '' : 's'} today`
                        : 'No watch yet today'}
                    </span>
                  </div>
                  {watch.results.length > 0 ? (
                    <ul className="mt-3 space-y-1">
                      {watch.results.slice(0, 3).map((result) => (
                        <li key={result.url}>
                          <a
                            href={result.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-tagline-2 text-primary-500">
                            {result.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <WatchPillarsForm brandId={brand.id} />
            </div>
          </>
        )}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Follow-ups due</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[680px]">
          People with no touch for 10 days, or never touched since they were saved. Log a touch to restart the clock.
        </p>
        {followUps.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No follow-up is due today.</p>
        ) : (
          <ul className="space-y-3">
            {followUps.map((person) => (
              <li key={person.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-yellow">{person.days_since} days</span>
                  <span className="badge badge-primary">{person.stage}</span>
                  <span className="text-tagline-2 text-secondary dark:text-accent font-medium">{person.name}</span>
                  {person.profile_url ? (
                    <a
                      href={person.profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-tagline-2 text-primary-500">
                      Open profile →
                    </a>
                  ) : null}
                </div>
                <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-1">{person.reason_due}</p>
                {person.next_step ? (
                  <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 mt-1">Next step: {person.next_step}</p>
                ) : null}
                <LogTouchForm brandId={brand.id} personId={person.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Outreach drafts</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[680px]">
          Write a message to a saved person. It waits for your approval and is never sent by Persona. Approval opens the
          draft in Content.
        </p>
        <OutreachForm brandId={brand.id} people={people.map((person) => ({ id: person.id, name: person.name }))} />
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Shortlist</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5">
          {people.length} person{people.length === 1 ? '' : 's'}. Each row keeps a profile link, the reason it was
          saved, a stage and a next step. Persona does not message anyone.
        </p>
        {people.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
            No one saved yet. Search a topic, then pick the people worth reading.
          </p>
        ) : (
          <ul className="space-y-3">
            {people.map((person) => (
              <li key={person.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-gray-light">{person.platform === 'x' ? 'X' : 'LinkedIn'}</span>
                  <span className="badge badge-primary">{person.stage}</span>
                  {person.topic ? (
                    <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">{person.topic}</span>
                  ) : null}
                </div>
                <p className="text-tagline-1 text-secondary dark:text-accent mt-2 font-medium">{person.name}</p>
                {person.handle ? (
                  <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">@{person.handle}</p>
                ) : null}
                {person.reason ? (
                  <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-2">{person.reason}</p>
                ) : null}
                {person.source_url ? (
                  <a
                    href={person.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-tagline-2 text-primary-500 mt-2 inline-block">
                    Open the profile →
                  </a>
                ) : null}
                {person.next_step ? (
                  <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 mt-2">
                    Next step: {person.next_step}
                  </p>
                ) : null}
                <PersonStageForm
                  brandId={brand.id}
                  personId={person.id}
                  stage={person.stage}
                  nextStep={person.next_step}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
