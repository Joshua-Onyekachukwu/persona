import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Content — Persona'),
};

type ContentRow = {
  id: string;
  platform: string | null;
  body: string;
  status: string;
  version: number;
  created_at: string;
  plan_task_id: string | null;
};

const statusTone: Record<string, string> = {
  draft: 'badge badge-gray-light',
  in_review: 'badge badge-yellow',
  approved: 'badge badge-green',
  handoff: 'badge badge-cyan',
  published: 'badge badge-green',
  archived: 'badge badge-gray-light',
};

export default async function ContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const { data } = await supabase
    .from('content_items')
    .select('id, platform, body, status, version, created_at, plan_task_id')
    .eq('brand_id', brand.id)
    .order('created_at', { ascending: false });
  const items = (data ?? []) as ContentRow[];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/brands/${brand.id}`}
            className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
            ← {brand.name}
          </Link>
          <h1 className="text-heading-3 mt-2">Content</h1>
          <p className="mt-2 max-w-[680px]">
            Every draft, its version and its decision. Nothing leaves this page without your approval.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/dashboard/brands/${brand.id}/plan`} className="btn btn-white btn-md dark:btn-transparent">
            <span>Weekly plan</span>
          </Link>
          <Link href={`/dashboard/brands/${brand.id}/content/new`} className="btn btn-primary btn-md dark:hover:btn-white">
            <span>New draft</span>
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border border-dashed bg-white p-8">
          <h2 className="text-heading-6">No draft yet</h2>
          <p className="mt-2 max-w-[560px]">
            Start from a plan task, or write one by hand. A draft waits in review until you approve or reject it.
          </p>
        </section>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/dashboard/brands/${brand.id}/content/${item.id}`}
                className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 hover:border-primary-300 block rounded-3xl border bg-white p-6 transition-colors">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-tagline-3 text-secondary dark:text-accent rounded-full bg-ns-cyan-light px-3 py-1">
                    {item.platform === 'x' ? 'X' : 'LinkedIn'}
                  </span>
                  <span className={statusTone[item.status] ?? 'badge badge-gray-light'}>{item.status.replace('_', ' ')}</span>
                  <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                    v{item.version} · {new Date(item.created_at).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-3 line-clamp-2">{item.body}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
