import {
  decideApproval,
  markHandoff,
  publishDraft,
  requestApproval,
  scheduleDraft,
} from '@/app/(app)/dashboard/brands/[id]/content/actions';
import { CopyDraftButton, DraftEditor, MetricsForm } from '@/components/dashboard/draft-forms';
import type { DraftCheck, DraftRef } from '@/lib/agent/draft';
import { listPostMetrics } from '@/lib/agent/reports';
import type { Db } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Draft — Persona'),
};

type Content = {
  id: string;
  platform: string | null;
  body: string;
  status: string;
  version: number;
  plan_task_id: string | null;
  draft_source: string | null;
  context_refs: DraftRef[] | null;
  draft_checks: DraftCheck[] | null;
  scheduled_for: string | null;
  published_at: string | null;
  external_url: string | null;
  created_at: string;
};

type Approval = { id: string; status: string; created_at: string };

const composerLink: Record<string, string> = {
  x: 'https://x.com/compose/post',
  linkedin: 'https://www.linkedin.com/feed/?shareActive=true',
};

const statusCopy: Record<string, string> = {
  draft: 'This draft is private. Send it for approval when the words are right.',
  in_review: 'Waiting for your decision. Nothing is published yet.',
  approved: 'Approved. Persona can publish it through a connected account, or you can copy it and mark it as handed off.',
  handoff: 'Handed off. The platform copy is in your hands, and the record is here.',
  published: 'Published through the platform API.',
};

const publishCopy: Record<string, string> = {
  published: 'Published through the platform API.',
  not_configured: 'The app keys for this platform are not set on the server yet. Add them to the environment, then try again.',
  no_account: 'No active account for this platform. Connect one in Accounts, then press Publish.',
  needs_reconnect: 'The platform rejected the token. Reconnect the account, then press Publish again.',
  rate_limited: 'The platform rate limit is reached. Try again later, or copy the text and hand it off.',
  blocked: 'A check or the permission gate stopped this publish. Open Activity for the exact rule.',
  not_ready: 'Only an approved draft can be published.',
  failed: 'The platform did not accept the post. Open Activity for the reason.',
  already_published: 'This post is already published.',
};

export default async function DraftPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; contentId: string }>;
  searchParams: Promise<{ publish?: string }>;
}) {
  const { id, contentId } = await params;
  const { publish } = (await searchParams) ?? {};
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const { data: contentData } = await supabase
    .from('content_items')
    .select('*')
    .eq('id', contentId)
    .eq('brand_id', brand.id)
    .maybeSingle();
  if (!contentData) {
    notFound();
  }
  const content = contentData as Content;

  const { data: approvalData } = await supabase
    .from('approval_requests')
    .select('id, status, created_at')
    .eq('brand_id', brand.id)
    .eq('action', 'publish')
    .order('created_at', { ascending: false })
    .limit(1);
  const approval = ((approvalData ?? [])[0] ?? null) as Approval | null;

  const platformLabel = content.platform === 'x' ? 'X' : 'LinkedIn';
  const limit = content.platform === 'x' ? 280 : 3000;
  const overLimit = content.body.length > limit;
  const checks = (content.draft_checks ?? []) as DraftCheck[];
  const refs = (content.context_refs ?? []) as DraftRef[];
  const failedChecks = checks.filter((check) => !check.ok);
  const metrics = ['handoff', 'published'].includes(content.status)
    ? await listPostMetrics(supabase as unknown as Db, brand.id, content.id)
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/brands/${brand.id}/content`}
            className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
            ← Content
          </Link>
          <h1 className="text-heading-3 mt-2">Draft for {platformLabel}</h1>
          <p className="text-tagline-2 text-secondary/50 dark:text-accent/50 mt-2">
            Version {content.version} · created {new Date(content.created_at).toLocaleDateString('en-GB')}
          </p>
        </div>
        <span
          className={
            content.status === 'approved' || content.status === 'published'
              ? 'badge badge-green'
              : content.status === 'in_review'
                ? 'badge badge-yellow'
                : 'badge badge-gray-light'
          }>
          {content.status.replace('_', ' ')}
        </span>
      </div>

      <section className="bg-ns-green/30 dark:bg-background-7 rounded-3xl p-5">
        <p className="text-tagline-2 text-secondary dark:text-accent">{statusCopy[content.status] ?? ''}</p>
      </section>

      {publish && publishCopy[publish] ? (
        <p
          role="status"
          className={
            publish === 'published'
              ? 'bg-ns-green-light text-secondary rounded-2xl px-5 py-3 text-sm'
              : 'bg-ns-yellow/50 text-secondary rounded-2xl px-5 py-3 text-sm'
          }>
          {publishCopy[publish]}
        </p>
      ) : null}

      {overLimit ? (
        <p className="bg-ns-red/40 text-secondary rounded-2xl px-5 py-3 text-sm">
          This draft is {content.body.length} characters. {platformLabel} allows {limit}. It cannot be handed off until
          you shorten it.
        </p>
      ) : null}

      {checks.length > 0 || refs.length > 0 ? (
        <section className="grid gap-6 lg:grid-cols-2">
          {checks.length > 0 ? (
            <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
              <h2 className="text-heading-6 mb-1">Checks</h2>
              <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mb-4">
                {failedChecks.length === 0
                  ? 'Every check passes.'
                  : `${failedChecks.length} check${failedChecks.length === 1 ? '' : 's'} failed.`}
              </p>
              <ul className="space-y-3">
                {checks.map((check) => (
                  <li key={check.id} className="flex items-start gap-3">
                    <span
                      className={
                        check.ok
                          ? 'bg-ns-green text-secondary mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs'
                          : 'bg-ns-red text-secondary mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs'
                      }>
                      {check.ok ? '✓' : '!'}
                    </span>
                    <span>
                      <span className="text-tagline-2 text-secondary dark:text-accent block font-medium">
                        {check.label}
                      </span>
                      <span className="text-tagline-3 text-secondary/60 dark:text-accent/60">{check.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {refs.length > 0 ? (
            <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
              <h2 className="text-heading-6 mb-1">Where the text comes from</h2>
              <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mb-4">
                The rows the agent cited. Open Memory or Profile to change them.
              </p>
              <ul className="space-y-3">
                {refs.map((ref) => (
                  <li key={`${ref.type}-${ref.id}`} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-3">
                    <span className="badge badge-gray-light">{ref.type === 'claim' ? 'Accepted fact' : 'Memory'}</span>
                    <p className="text-tagline-2 text-secondary dark:text-accent mt-2">{ref.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-2">The text</h2>
          {content.draft_source === 'model' ? (
            <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mb-4">
              Written by the agent from your saved rows. Edit it freely; the checks run again when you save.
            </p>
          ) : null}
          {content.draft_source === 'rows' ? (
            <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mb-4">
              A starting draft, copied from one saved row because the model was not available. Add your own words
              before you send it.
            </p>
          ) : null}
          {content.status === 'draft' ? (
            <DraftEditor brandId={brand.id} contentId={content.id} body={content.body} version={content.version} />
          ) : (
            <p className="text-tagline-1 text-secondary dark:text-accent whitespace-pre-wrap">{content.body}</p>
          )}
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 h-fit space-y-4 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6">Decision</h2>

          {approval && approval.status !== 'pending' ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
              Last request: {approval.status} on {new Date(approval.created_at).toLocaleDateString('en-GB')}.
            </p>
          ) : null}

          {content.status === 'draft' ? (
            <form action={requestApproval}>
              <input type="hidden" name="brandId" value={brand.id} />
              <input type="hidden" name="contentId" value={content.id} />
              <button
                type="submit"
                disabled={failedChecks.length > 0}
                className="btn btn-primary btn-md dark:hover:btn-white disabled:opacity-50">
                <span>Send for approval</span>
              </button>
              {failedChecks.length > 0 ? (
                <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 mt-2">
                  Fix the failed checks first. Persona holds the draft until they pass.
                </p>
              ) : null}
            </form>
          ) : null}

          {content.status === 'in_review' && approval?.status === 'pending' ? (
            <form action={decideApproval} className="flex flex-wrap gap-2">
              <input type="hidden" name="brandId" value={brand.id} />
              <input type="hidden" name="contentId" value={content.id} />
              <button type="submit" name="decision" value="approved" className="btn btn-primary btn-md dark:hover:btn-white">
                <span>Approve</span>
              </button>
              <button type="submit" name="decision" value="rejected" className="btn btn-white btn-md dark:btn-transparent">
                <span>Reject</span>
              </button>
            </form>
          ) : null}

          {content.status === 'approved' ? (
            <div className="space-y-3">
              <form action={publishDraft}>
                <input type="hidden" name="brandId" value={brand.id} />
                <input type="hidden" name="contentId" value={content.id} />
                <button type="submit" className="btn btn-primary btn-md dark:hover:btn-white w-full">
                  <span>Publish to {platformLabel} now</span>
                </button>
              </form>
              <CopyDraftButton text={content.body} />
              <a
                href={composerLink[content.platform ?? 'linkedin']}
                target="_blank"
                rel="noreferrer"
                className="btn btn-white btn-md dark:btn-transparent block text-center">
                <span>Open {platformLabel}</span>
              </a>
              <form action={markHandoff}>
                <input type="hidden" name="brandId" value={brand.id} />
                <input type="hidden" name="contentId" value={content.id} />
                <button type="submit" disabled={overLimit} className="text-tagline-2 text-secondary/60 dark:text-accent/60 disabled:opacity-50">
                  Mark as handed off
                </button>
              </form>
              <Link href={`/dashboard/brands/${brand.id}/accounts`} className="text-tagline-2 text-primary-500 block">
                Accounts and connections →
              </Link>
            </div>
          ) : null}

          {content.status === 'published' ? (
            <div className="space-y-3">
              {content.external_url ? (
                <a
                  href={content.external_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-white btn-md dark:btn-transparent block text-center">
                  <span>Open the post on {platformLabel}</span>
                </a>
              ) : null}
              {content.published_at ? (
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                  Published {new Date(content.published_at).toLocaleString('en-GB')}.
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            Publishing runs the draft checks and the permission gate first. Without a connected account or app keys,
            the last step is a copy and a paste.
          </p>
        </section>
      </div>

      {['draft', 'in_review', 'approved'].includes(content.status) ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Calendar</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4 max-w-[640px]">
            When this draft is due, Persona runs the checks again and asks for approval on time. Times are UTC.
            {content.scheduled_for
              ? ` Scheduled for ${new Date(content.scheduled_for).toUTCString()}.`
              : ' Not on the calendar yet.'}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <form action={scheduleDraft} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="brandId" value={brand.id} />
              <input type="hidden" name="contentId" value={content.id} />
              <div className="space-y-1">
                <label htmlFor="scheduledFor" className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                  Date and time (UTC)
                </label>
                <input
                  id="scheduledFor"
                  name="scheduledFor"
                  type="datetime-local"
                  required
                  defaultValue={
                    content.scheduled_for ? new Date(content.scheduled_for).toISOString().slice(0, 16) : ''
                  }
                  className="auth-form-input !w-auto !py-2 text-sm"
                />
              </div>
              <button type="submit" className="btn btn-white btn-sm dark:btn-transparent">
                <span>Save on calendar</span>
              </button>
            </form>
            {content.scheduled_for ? (
              <form action={scheduleDraft}>
                <input type="hidden" name="brandId" value={brand.id} />
                <input type="hidden" name="contentId" value={content.id} />
                <button type="submit" className="text-tagline-2 text-secondary/50 dark:text-accent/50">
                  Remove from calendar
                </button>
              </form>
            ) : null}
          </div>
        </section>
      ) : null}

      {['handoff', 'published'].includes(content.status) ? (
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Post metrics</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4 max-w-[640px]">
            Copy the numbers from the platform after you post. Persona does not read them from the API yet. The weekly
            review uses the saved numbers.
          </p>
          <MetricsForm brandId={brand.id} contentId={content.id} />
          {metrics.length > 0 ? (
            <ul className="mt-5 space-y-2">
              {metrics.map((row) => (
                <li key={row.id} className="text-tagline-2 text-secondary/70 dark:text-accent/70">
                  {new Date(row.captured_at).toLocaleString('en-GB')}: {row.views} views, {row.likes} likes, {row.replies}{' '}
                  replies, {row.reposts} reposts.
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-4">No metrics saved yet.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
