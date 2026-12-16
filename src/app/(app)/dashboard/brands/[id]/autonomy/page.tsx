import { ModeForm, PauseForm, PermissionForm } from '@/components/dashboard/autonomy-forms';
import {
  actionLabels,
  earnedAutonomy,
  getSettings,
  listPermissions,
} from '@/lib/agent/autonomy';
import { listQueue } from '@/lib/agent/queue';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Autonomy — Persona'),
};

const modeCopy: Record<string, string> = {
  review: 'Ask before every public action.',
  supervised: 'Ask for public actions, draft and research alone.',
  autonomous: 'Run public actions inside the saved limits.',
};

export default async function AutonomyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;
  const db = supabase as unknown as Db;

  const [settings, permissions, earned, queue, audit] = await Promise.all([
    getSettings(db, brand.id),
    listPermissions(db, brand.id),
    earnedAutonomy(db, brand.id),
    listQueue(db, brand.id, 20),
    supabase
      .from('audit_logs')
      .select('id, action, target, metadata, created_at')
      .eq('brand_id', brand.id)
      .in('action', ['mode_changed', 'permission_changed', 'brand_paused', 'brand_resumed', 'auto_action', 'action_stopped'])
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const auditRows = (audit.data ?? []) as {
    id: string;
    action: string;
    target: string | null;
    metadata: Record<string, unknown> | null;
    created_at: string;
  }[];

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Autonomy</h1>
        <p className="mt-2 max-w-[680px]">
          Set how much Persona may do alone. The permission gate is code, not a prompt. Every change writes an audit
          row, and every automatic action points at the rule that allowed it.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-1">Mode</h2>
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-4">
            Current mode: <span className="badge badge-primary">{settings.mode}</span> {modeCopy[settings.mode]}
          </p>
          <ModeForm brandId={brand.id} mode={settings.mode} canAutonomous={earned.eligible || settings.mode === 'autonomous'} />
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-3">Pause</h2>
          <PauseForm brandId={brand.id} paused={settings.paused} />
          <div className="border-stroke-2 dark:border-stroke-6 mt-6 border-t pt-4">
            <h3 className="text-tagline-2 text-secondary dark:text-accent font-medium">Earned autonomy</h3>
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2">{earned.reason}</p>
            <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-1">
              The offer needs approved model drafts at version 1 with every check passing. A handoff is not counted as
              a published post.
            </p>
          </div>
        </section>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Permissions</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5 max-w-[680px]">
          Auto runs inside the limits. Ask waits for your approval. Off stops the action. A mode change resets these
          rows to that mode&apos;s defaults.
        </p>
        <ul className="space-y-4">
          {permissions.map((row) => (
            <li key={row.action} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-tagline-1 text-secondary dark:text-accent font-medium">
                  {actionLabels[row.action]}
                </span>
                <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">{row.action}</span>
              </div>
              <div className="mt-3">
                <PermissionForm
                  brandId={brand.id}
                  action={row.action}
                  label={actionLabels[row.action]}
                  value={row.value}
                  daily={row.limits.daily}
                  weekly={row.limits.weekly}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-3">Queue</h2>
          {queue.length === 0 ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
              No job yet. Scheduled runs and reports add jobs here. A paused brand keeps its jobs.
            </p>
          ) : (
            <ul className="space-y-2">
              {queue.map((row) => (
                <li key={row.id} className="text-tagline-2 text-secondary/70 dark:text-accent/70 flex flex-wrap items-center gap-2">
                  <span className="badge badge-gray-light">{row.status.replace('_', ' ')}</span>
                  <span>{row.task_type.replaceAll('_', ' ')}</span>
                  <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                    attempt {row.attempts} of {row.max_attempts}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
          <h2 className="text-heading-6 mb-3">Rule history</h2>
          {auditRows.length === 0 ? (
            <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No rule change or automatic action yet.</p>
          ) : (
            <ul className="space-y-3">
              {auditRows.map((row) => (
                <li key={row.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-gray-light">{row.action.replaceAll('_', ' ')}</span>
                    <span className="text-tagline-3 text-secondary/50 dark:text-accent/50">
                      {new Date(row.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {row.metadata?.rule ? (
                    <p className="text-tagline-2 text-secondary/70 dark:text-accent/70 mt-1">
                      Rule: {String(row.metadata.rule)}
                      {row.metadata.action ? ` · action: ${String(row.metadata.action)}` : ''}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
