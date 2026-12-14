import { removeMemory } from '@/app/(app)/dashboard/brands/[id]/memory/actions';
import { MemoryEditForm, MemoryForm } from '@/components/dashboard/memory-forms';
import { listMemory, listSupersededMemory, searchMemory, type MemoryItem } from '@/lib/agent/memory';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand, ProfileSource } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Memory — Persona'),
};

const kindTone: Record<string, string> = {
  fact: 'badge badge-primary',
  preference: 'badge badge-green',
  boundary: 'badge badge-yellow',
  opinion: 'badge badge-gray-light',
  lesson: 'badge badge-green',
  interaction: 'badge badge-gray-light',
  event: 'badge badge-gray-light',
};

function sourceLabel(source: ProfileSource) {
  return source.title || source.url || (source.raw_text ? source.raw_text.slice(0, 60) : 'Source');
}

function MemoryRow({
  memory,
  source,
  sources,
}: {
  memory: MemoryItem;
  source: string | null;
  sources: { id: string; label: string }[];
}) {
  return (
    <li className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={kindTone[memory.kind] ?? 'badge badge-gray-light'}>{memory.kind}</span>
        <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">{memory.confidence}</span>
        {memory.topics.length > 0 ? (
          <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            {memory.topics.join(' · ')}
          </span>
        ) : null}
      </div>
      <p className="text-tagline-2 text-secondary dark:text-accent mt-2">{memory.content}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          {source ? `Source: ${source}` : 'Your own words'} · {new Date(memory.created_at).toLocaleDateString('en-GB')}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <MemoryEditForm memory={memory} sources={sources} />
          <form action={removeMemory}>
            <input type="hidden" name="brandId" value={memory.brand_id} />
            <input type="hidden" name="memoryId" value={memory.id} />
            <button type="submit" className="text-tagline-3 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
              Remove from memory
            </button>
          </form>
        </div>
      </div>
    </li>
  );
}

export default async function MemoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const { q } = await searchParams;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const db = supabase as unknown as Db;

  const query = (q ?? '').trim();
  const [memories, found, superseded, { data: sourceData }] = await Promise.all([
    query ? Promise.resolve([]) : listMemory(db, brand.id),
    query ? searchMemory(db, brand.id, query, 40) : Promise.resolve([]),
    query ? Promise.resolve([]) : listSupersededMemory(db, brand.id),
    supabase.from('profile_sources').select('*').eq('brand_id', brand.id).order('created_at', { ascending: false }),
  ]);

  const sources = (sourceData ?? []) as ProfileSource[];
  const sourceOptions = sources.map((source) => ({ id: source.id, label: sourceLabel(source) }));
  const sourceById = new Map(sources.map((source) => [source.id, sourceLabel(source)]));
  const rows = query ? found : memories;
  const contentById = new Map([...memories, ...superseded].map((item) => [item.id, item.content]));

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Memory</h1>
        <p className="mt-2 max-w-[680px]">
          What Persona remembers about you. A preference or a boundary is your own words. A fact needs a source. The
          agent reads these rows before it plans or writes.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Search memory</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
          Full-text search over every active row.
        </p>
        <form method="get" className="flex flex-wrap gap-3">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="migrations, hiring, no emoji"
            className="auth-form-input max-w-[420px] flex-1"
          />
          <button type="submit" className="btn btn-primary btn-md">
            <span>Search</span>
          </button>
          {query ? (
            <Link
              href={`/dashboard/brands/${brand.id}/memory`}
              className="text-tagline-2 text-secondary/60 dark:text-accent/60 self-center hover:text-primary-500">
              Clear
            </Link>
          ) : null}
        </form>

        <div className="mt-6">
          {query ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-3">
              {rows.length} result{rows.length === 1 ? '' : 's'} for “{query}”.
            </p>
          ) : null}
          {rows.length === 0 ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
              {query ? 'No active row matches that phrase.' : 'No memory yet. Add the first row below.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {rows.map((memory) => (
                <MemoryRow
                  key={memory.id}
                  memory={memory}
                  source={memory.source_id ? sourceById.get(memory.source_id) ?? 'Source removed' : null}
                  sources={sourceOptions}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Add a memory</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[640px]">
          One sentence per row. A fact with no source and no statement from you is a question, not a fact.
        </p>
        <MemoryForm brandId={brand.id} sources={sourceOptions} />
      </section>

      {!query && superseded.length > 0 ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">History</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4 max-w-[640px]">
            Old rows kept after an edit. They do not appear in search, plans or drafts.
          </p>
          <ul className="space-y-3">
            {superseded.map((memory) => (
              <li key={memory.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={kindTone[memory.kind] ?? 'badge badge-gray-light'}>{memory.kind}</span>
                  <span className="badge badge-gray-light">superseded</span>
                </div>
                <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2 line-through">
                  {memory.content}
                </p>
                {memory.superseded_by ? (
                  <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-2">
                    Replaced by: {contentById.get(memory.superseded_by) ?? 'a newer row'}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
