import {
  decideApproval,
  markHandoff,
  requestApproval,
} from '@/app/(app)/dashboard/brands/[id]/content/actions';
import { CopyDraftButton, DraftEditor } from '@/components/dashboard/draft-forms';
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
  approved: 'Approved. Copy the text into the platform, or mark it as handed off.',
  handoff: 'Handed off. The platform copy is in your hands, and the record is here.',
  published: 'Published through the platform API.',
};

export default async function DraftPage({ params }: { params: Promise<{ id: string; contentId: string }> }) {
  const { id, contentId } = await params;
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

      {overLimit ? (
        <p className="bg-ns-red/40 text-secondary rounded-2xl px-5 py-3 text-sm">
          This draft is {content.body.length} characters. {platformLabel} allows {limit}. It cannot be handed off until
          you shorten it.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-4">The text</h2>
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
              <button type="submit" className="btn btn-primary btn-md dark:hover:btn-white">
                <span>Send for approval</span>
              </button>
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
            </div>
          ) : null}

          <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            No platform app is connected yet, so the last step is a copy and a paste. When the X and LinkedIn apps are
            approved, the same approval sends the post through their APIs.
          </p>
        </section>
      </div>
    </div>
  );
}
