import { DraftComposer, GenerateDraftForm } from '@/components/dashboard/draft-forms';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('New draft — Persona'),
};

type PlanTask = {
  id: string;
  title: string;
  brief: string | null;
  reason: string | null;
  platform: string | null;
};

export default async function NewDraftPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ task?: string }>;
}) {
  const { id } = await params;
  const { task: taskId } = await searchParams;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const { data: taskData } = taskId
    ? await supabase
        .from('plan_tasks')
        .select('id, title, brief, reason, platform')
        .eq('id', taskId)
        .eq('brand_id', brand.id)
        .maybeSingle()
    : { data: null };
  const task = (taskData ?? null) as PlanTask | null;
  const platform = task?.platform === 'x' ? 'x' : 'linkedin';

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}/content`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← Content
        </Link>
        <h1 className="text-heading-3 mt-2">New draft</h1>
        <p className="mt-2 max-w-[680px]">
          Write the post, then send it for approval. Persona keeps the text and the decision, and never posts on its
          own.
        </p>
      </div>

      {task ? (
        <section className="bg-ns-green/30 dark:bg-background-7 rounded-3xl p-6">
          <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 uppercase">From the weekly plan</p>
          <h2 className="text-heading-6 mt-2">{task.title}</h2>
          {task.brief ? <p className="text-tagline-2 mt-2 max-w-[640px]">{task.brief}</p> : null}
          {task.reason ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2">Why: {task.reason}</p>
          ) : null}
          <div className="mt-5">
            <GenerateDraftForm brandId={brand.id} planTaskId={task.id} platform={platform} />
          </div>
        </section>
      ) : null}

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <DraftComposer brandId={brand.id} planTaskId={task?.id} platform={platform} />
      </section>
    </div>
  );
}
