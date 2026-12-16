import { acceptMonthlyCheck } from '@/app/(app)/dashboard/brands/[id]/reports/actions';
import { RunReportForm } from '@/components/dashboard/report-forms';
import {
  listReports,
  type DailyLineBody,
  type MonthlyCheckBody,
  type ReportRow,
  type WeeklyReviewBody,
} from '@/lib/agent/reports';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Reports — Persona'),
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-tagline-1 text-secondary dark:text-accent font-medium">{title}</h3>
      <div className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-1">{children}</div>
    </div>
  );
}

function WeeklyView({ body }: { body: WeeklyReviewBody }) {
  return (
    <div className="space-y-4">
      <Section title="Goal progress">
        {body.goal ? (
          <p>
            {body.goal.title}
            {body.goal.metric ? ` (${body.goal.metric})` : ''}: {body.goal.publishedThisWeek} published or handed off
            this week. The cadence target is {body.goal.targetPosts}.
          </p>
        ) : (
          <p>No active goal.</p>
        )}
      </Section>
      <Section title="Reach">
        {body.reach.hasData ? (
          <p>
            {body.reach.views} views, {body.reach.likes} likes, {body.reach.replies} replies, {body.reach.reposts} reposts
            from saved metrics.
          </p>
        ) : (
          <p>No platform metrics yet. Add numbers on a handed off or published draft.</p>
        )}
      </Section>
      <Section title="Relationships">
        <p>
          {body.relationships.newThisWeek} new saved people, {body.relationships.touchedThisWeek} touched,{' '}
          {body.relationships.followUpsDue} follow-ups due.
        </p>
      </Section>
      <Section title="Content">
        <p>
          {body.content.published} published, {body.content.handoff} handed off, {body.content.waiting} waiting,{' '}
          {body.content.rejected} rejected.
        </p>
      </Section>
      <Section title="What worked">
        {body.worked.length === 0 ? (
          <p>No metrics to compare yet.</p>
        ) : (
          <ul className="space-y-1">
            {body.worked.map((row, index) => (
              <li key={index}>
                {row.title} — {row.detail}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="What did not">
        {body.didNot.length === 0 ? (
          <p>Not enough metrics to name a weakest post.</p>
        ) : (
          <ul className="space-y-1">
            {body.didNot.map((row, index) => (
              <li key={index}>
                {row.title} — {row.detail}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Lessons">
        {body.lessons.length === 0 ? (
          <p>No new lesson memory this week.</p>
        ) : (
          <ul className="space-y-1">
            {body.lessons.map((lesson, index) => (
              <li key={index}>{lesson}</li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Opportunities">
        {body.opportunities.length === 0 ? (
          <p>No new open opportunity this week.</p>
        ) : (
          <ul className="space-y-1">
            {body.opportunities.map((row, index) => (
              <li key={index}>
                {row.title}
                {row.reason ? ` — ${row.reason}` : ''}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Decisions needed">
        {body.decisions.length === 0 ? <p>No decision is waiting.</p> : <ul>{body.decisions.map((line, i) => <li key={i}>{line}</li>)}</ul>}
      </Section>
      <Section title="Next week">
        {body.nextWeek.length === 0 ? (
          <p>No approved or proposed plan tasks yet. Build the plan in Plan.</p>
        ) : (
          <ul className="space-y-1">
            {body.nextWeek.map((task, index) => (
              <li key={index}>
                {task.title}
                {task.reason ? ` — ${task.reason}` : ''}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function MonthlyView({ body }: { body: MonthlyCheckBody }) {
  return (
    <div className="space-y-4">
      <Section title="Evidence">
        <ul className="space-y-1">
          {body.evidence.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </Section>
      <Section title="Audience">
        <ul className="space-y-1">
          {body.audiences.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </Section>
      <Section title="Recommendation">
        <p>
          <span className={body.recommendation.kind === 'change' ? 'badge badge-yellow' : 'badge badge-green'}>
            {body.recommendation.kind === 'change' ? 'One change' : 'Keep going'}
          </span>{' '}
          {body.recommendation.summary}
        </p>
      </Section>
    </div>
  );
}

function ReportCard({
  report,
  brandId,
  canAccept,
}: {
  report: ReportRow;
  brandId: string;
  canAccept?: boolean;
}) {
  return (
    <article className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="badge badge-primary">{report.kind}</span>
        <span className="text-tagline-2 text-secondary/60 dark:text-accent/60">Week or day of {report.period_start}</span>
      </div>

      {report.kind === 'daily' ? (
        <ul className="mt-4 space-y-1">
          {(report.body as unknown as DailyLineBody).lines?.map((line, index) => (
            <li key={index} className="text-tagline-2 text-secondary/70 dark:text-accent/70">
              {line}
            </li>
          ))}
        </ul>
      ) : null}

      {report.kind === 'weekly' ? (
        <div className="mt-4">
          <WeeklyView body={report.body as unknown as WeeklyReviewBody} />
        </div>
      ) : null}

      {report.kind === 'monthly' ? (
        <div className="mt-4">
          <MonthlyView body={report.body as unknown as MonthlyCheckBody} />
          {canAccept && (report.body as unknown as MonthlyCheckBody).recommendation?.kind === 'change' ? (
            <form action={acceptMonthlyCheck} className="mt-4">
              <input type="hidden" name="brandId" value={brandId} />
              <input type="hidden" name="reportId" value={report.id} />
              <button type="submit" className="btn btn-primary btn-md dark:hover:btn-white">
                <span>Accept this change</span>
              </button>
              <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-2">
                Accepting saves a new strategy version. The old version stays in the history.
              </p>
            </form>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export default async function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const db = supabase as unknown as Db;

  const [daily, weekly, monthly] = await Promise.all([
    listReports(db, brand.id, 'daily', 7),
    listReports(db, brand.id, 'weekly', 6),
    listReports(db, brand.id, 'monthly', 6),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Reports</h1>
        <p className="mt-2 max-w-[680px]">
          The daily line, the weekly review and the monthly check. Every number comes from a saved row. A handoff is
          never counted as a published post.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-2">Daily line</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">Three to six lines for today.</p>
          <RunReportForm brandId={brand.id} kind="daily" label="Build today’s line" />
        </section>
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-2">Weekly review</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">One screen for this week.</p>
          <RunReportForm brandId={brand.id} kind="weekly" label="Build this week’s review" />
        </section>
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-2">Monthly check</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
            One strategy change, or keep going.
          </p>
          <RunReportForm brandId={brand.id} kind="monthly" label="Build the monthly check" />
        </section>
      </div>

      <section className="space-y-4">
        <h2 className="text-heading-5">Monthly checks</h2>
        {monthly.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No monthly check yet.</p>
        ) : (
          monthly.map((report) => <ReportCard key={report.id} report={report} brandId={brand.id} canAccept />)
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-heading-5">Weekly reviews</h2>
        {weekly.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No weekly review yet.</p>
        ) : (
          weekly.map((report) => <ReportCard key={report.id} report={report} brandId={brand.id} />)
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-heading-5">Daily lines</h2>
        {daily.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No daily line yet.</p>
        ) : (
          daily.map((report) => <ReportCard key={report.id} report={report} brandId={brand.id} />)
        )}
      </section>
    </div>
  );
}
