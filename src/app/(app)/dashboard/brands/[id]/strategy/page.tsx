import { closeGoal } from '@/app/(app)/dashboard/brands/[id]/strategy/actions';
import { AudienceForm, GoalForm, PolicyForm, StrategyForm } from '@/components/dashboard/strategy-forms';
import { createClient } from '@/lib/supabase/server';
import type { Brand, Goal } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Strategy — Persona'),
};

type Strategy = {
  positioning: string | null;
  pillars: string[];
  cadence: { level?: string } | null;
};

type Audience = { id: string; name: string; description: string | null; keywords: string[] };

export default async function StrategyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const [{ data: strategyData }, { data: goalData }, { data: audienceData }, { data: policyData }] = await Promise.all([
    supabase.from('brand_strategies').select('*').eq('brand_id', id).maybeSingle(),
    supabase.from('user_goals').select('*').eq('brand_id', id).order('created_at', { ascending: false }),
    supabase.from('audience_segments').select('*').eq('brand_id', id).order('created_at', { ascending: true }),
    supabase.from('autonomy_policies').select('*').eq('brand_id', id).eq('action', 'publish').maybeSingle(),
  ]);

  const strategy = (strategyData ?? null) as Strategy | null;
  const goals = (goalData ?? []) as Goal[];
  const audiences = (audienceData ?? []) as Audience[];
  const policyLevel = (policyData as { level?: string } | null)?.level ?? 'ask';

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Strategy</h1>
        <p className="mt-2 max-w-[680px]">
          One goal, a clear audience and a cadence you can keep. The plan uses these rows. It does not guess them.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">Position and voice</h2>
          <StrategyForm
            brandId={brand.id}
            positioning={strategy?.positioning ?? ''}
            pillars={(strategy?.pillars ?? []).join(', ')}
            cadence={strategy?.cadence?.level ?? 'steady'}
          />
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Goals</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">{goals.length} goal(s)</p>
          <GoalForm brandId={brand.id} />
          {goals.length > 0 ? (
            <ul className="border-stroke-2 dark:border-stroke-6 mt-6 space-y-3 border-t pt-4">
              {goals.map((goal) => (
                <li key={goal.id} className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-tagline-2 text-secondary dark:text-accent">{goal.title}</p>
                      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                        {goal.metric ?? 'No measure'}
                        {goal.target_date ? ` · by ${goal.target_date}` : ''}
                      </p>
                    </div>
                    <span
                      className={
                        goal.status === 'active' ? 'badge badge-green' : 'badge badge-gray-light'
                      }>
                      {goal.status}
                    </span>
                  </div>
                  {goal.status === 'active' ? (
                    <form action={closeGoal} className="flex gap-2">
                      <input type="hidden" name="goalId" value={goal.id} />
                      <input type="hidden" name="brandId" value={brand.id} />
                      <button type="submit" name="status" value="done" className="btn btn-white btn-sm dark:btn-transparent">
                        <span>Mark done</span>
                      </button>
                      <button
                        type="submit"
                        name="status"
                        value="dropped"
                        className="btn btn-white btn-sm dark:btn-transparent">
                        <span>Drop</span>
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Audiences</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">{audiences.length} audience(s)</p>
          <AudienceForm brandId={brand.id} />
          {audiences.length > 0 ? (
            <ul className="border-stroke-2 dark:border-stroke-6 mt-6 space-y-3 border-t pt-4">
              {audiences.map((audience) => (
                <li key={audience.id}>
                  <p className="text-tagline-2 text-secondary dark:text-accent">{audience.name}</p>
                  <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                    {audience.description ?? 'No description'}
                  </p>
                  {audience.keywords.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {audience.keywords.map((keyword) => (
                        <span key={keyword} className="badge badge-gray-light">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">Publishing policy</h2>
          <PolicyForm brandId={brand.id} level={policyLevel} />
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-6">
            Every publish decision is written to the audit log. A paused brand stops queued work before it runs.
          </p>
        </section>
      </div>
    </div>
  );
}
