import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Activity — Persona'),
};

type ActivityEvent = {
  at: string;
  group: 'Plan' | 'Approval' | 'Decision' | 'Handoff' | 'Publish' | 'Audit';
  title: string;
  detail: string;
  result: string;
  tone: string;
};

type ActivityRow = { kind: string; summary: string; created_at: string };
type RequestRow = { action: string; platform: string | null; status: string; created_at: string };
type DecisionRow = { decision: string; decided_at: string };
type AuditRow = { action: string; target: string | null; created_at: string };

const resultTone: Record<string, string> = {
  ok: 'badge badge-green',
  wait: 'badge badge-yellow',
  stopped: 'badge badge-gray-light',
};

const groupTone: Record<ActivityEvent['group'], string> = {
  Plan: 'badge badge-primary',
  Approval: 'badge badge-yellow',
  Decision: 'badge badge-green',
  Handoff: 'badge badge-cyan',
  Publish: 'badge badge-green',
  Audit: 'badge badge-gray-light',
};

const auditCopy: Record<string, { title: string; detail: string }> = {
  approval_requested: { title: 'Approval requested', detail: 'A draft was sent for your decision.' },
  draft_approved: { title: 'Draft approved', detail: 'You approved the draft for publishing.' },
  draft_rejected: { title: 'Draft rejected', detail: 'You rejected the draft and kept it private.' },
  manual_handoff: { title: 'Draft handed off', detail: 'The approved text was copied and marked as handed off.' },
  post_published: { title: 'Post published', detail: 'Sent through the platform API after the checks and the gate.' },
  account_connected: { title: 'Account connected', detail: 'A platform account was connected and its tokens stored encrypted.' },
  account_token_refreshed: { title: 'Token refreshed', detail: 'An access token was refreshed before it expired.' },
  account_connect_failed: { title: 'Account connection failed', detail: 'The platform connection did not finish.' },
};

function timeLabel(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const [{ data: runs }, { data: requests }, { data: decisions }, { data: audit }] = await Promise.all([
      supabase
        .from('agent_activity')
        .select('kind, summary, created_at')
        .eq('brand_id', brand.id)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('approval_requests')
        .select('action, platform, status, created_at')
        .eq('brand_id', brand.id)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('approval_decisions')
        .select('decision, decided_at')
        .eq('brand_id', brand.id)
        .order('decided_at', { ascending: false })
        .limit(100),
      supabase
        .from('audit_logs')
        .select('action, target, created_at')
        .eq('brand_id', brand.id)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

  const events: ActivityEvent[] = [];

  ((runs ?? []) as ActivityRow[]).forEach((row) => {
    const isPublish = row.kind === 'publish';
    events.push({
      at: row.created_at,
      group: isPublish ? 'Publish' : 'Plan',
      title: row.kind === 'plan' ? 'Plan run' : isPublish ? 'Post published' : `Run: ${row.kind}`,
      detail: row.summary,
      result: isPublish ? 'published' : 'done',
      tone: resultTone.ok,
    });
  });

  ((requests ?? []) as RequestRow[]).forEach((row) => {
    events.push({
      at: row.created_at,
      group: 'Approval',
      title: 'Approval request',
      detail: `${row.action.replaceAll('_', ' ')}${row.platform ? ` on ${row.platform === 'x' ? 'X' : 'LinkedIn'}` : ''}`,
      result: row.status,
      tone: row.status === 'pending' ? resultTone.wait : resultTone.ok,
    });
  });

  ((decisions ?? []) as DecisionRow[]).forEach((row) => {
    events.push({
      at: row.decided_at,
      group: 'Decision',
      title: row.decision === 'approved' ? 'Draft approved' : 'Draft rejected',
      detail: 'Recorded with the person who decided.',
      result: row.decision,
      tone: row.decision === 'approved' ? resultTone.ok : resultTone.stopped,
    });
  });

  ((audit ?? []) as AuditRow[]).forEach((row) => {
    const copy = auditCopy[row.action] ?? { title: row.action.replaceAll('_', ' '), detail: 'Recorded action.' };
    const isHandoff = row.action === 'manual_handoff';
    const isPublish = row.action === 'post_published';
    events.push({
      at: row.created_at,
      group: isHandoff ? 'Handoff' : isPublish ? 'Publish' : 'Audit',
      title: copy.title,
      detail: copy.detail,
      result: row.action.includes('rejected')
        ? 'stopped'
        : isHandoff
          ? 'copied'
          : isPublish
            ? 'published'
            : 'recorded',
      tone: isHandoff ? groupTone.Handoff : isPublish ? groupTone.Publish : groupTone.Audit,
    });
  });

  events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/brands/${brand.id}`}
            className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
            ← {brand.name}
          </Link>
          <h1 className="text-heading-3 mt-2">Activity</h1>
          <p className="mt-2 max-w-[680px]">
            Every recorded event for this brand: plan runs, approval requests, decisions, handoffs and audit rows. Newest
            first.
          </p>
        </div>
        <span className="badge badge-gray-light">{events.length} event(s)</span>
      </div>

      {events.length === 0 ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border border-dashed bg-white p-8">
          <h2 className="text-heading-6">Nothing recorded yet</h2>
          <p className="mt-2 max-w-[560px]">
            Build a weekly plan or send a draft for approval. Each step writes a row here with its time and result.
          </p>
        </section>
      ) : (
        <ol className="space-y-3">
          {events.map((event, index) => (
            <li
              key={`${event.at}-${event.title}-${index}`}
              className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-tagline-3 text-secondary/60 dark:text-accent/60 w-[112px] shrink-0">
                  {timeLabel(event.at)}
                </span>
                <span className={groupTone[event.group]}>{event.group}</span>
                <span className={event.tone}>{event.result}</span>
              </div>
              <p className="text-tagline-2 text-secondary dark:text-accent mt-2 font-medium">{event.title}</p>
              <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-1">{event.detail}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
