import { ChatForm } from '@/components/dashboard/chat-form';
import type { ChangeLine } from '@/lib/agent/chat';
import { createClient } from '@/lib/supabase/server';
import type { Brand } from '@/lib/types';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  ...generateMetadata('Chat — Persona'),
};

type Message = { id: string; role: string; content: string; created_at: string };
type Change = { id: string; instruction: string; diff: ChangeLine[]; applied_at: string };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: brandData } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brandData) {
    notFound();
  }
  const brand = brandData as Brand;

  const [{ data: messageData }, { data: changeData }] = await Promise.all([
    supabase
      .from('agent_messages')
      .select('id, role, content, created_at')
      .eq('brand_id', brand.id)
      .order('created_at', { ascending: true })
      .limit(60),
    supabase
      .from('agent_changes')
      .select('id, instruction, diff, applied_at')
      .eq('brand_id', brand.id)
      .order('applied_at', { ascending: false })
      .limit(10),
  ]);

  const messages = (messageData ?? []) as Message[];
  const changes = ((changeData ?? []) as Change[]).map((change) => ({
    ...change,
    diff: Array.isArray(change.diff) ? change.diff : [],
  }));

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={`/dashboard/brands/${brand.id}`}
          className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
          ← {brand.name}
        </Link>
        <h1 className="text-heading-3 mt-2">Chat</h1>
        <p className="mt-2 max-w-[680px]">
          Tell Persona what to change. It writes a memory or a strategy row, then shows you exactly what changed.
          Chat cannot grant a permission.
        </p>
      </div>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-4">Thread</h2>
        {messages.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5">
            No message yet. Start with “Focus on AI engineering this month”.
          </p>
        ) : (
          <ul className="mb-6 space-y-3">
            {messages.map((message) => (
              <li
                key={message.id}
                className={
                  message.role === 'user'
                    ? 'bg-primary-500/10 ml-auto max-w-[85%] rounded-2xl px-4 py-3'
                    : 'bg-ns-green/30 dark:bg-background-7 max-w-[85%] rounded-2xl px-4 py-3'
                }>
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mb-1">
                  {message.role === 'user' ? 'You' : 'Persona'} ·{' '}
                  {new Date(message.created_at).toLocaleDateString('en-GB')}
                </p>
                <p className="text-tagline-2 text-secondary dark:text-accent whitespace-pre-wrap">{message.content}</p>
              </li>
            ))}
          </ul>
        )}
        <ChatForm brandId={brand.id} />
      </section>

      <section className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-6">
        <h2 className="text-heading-6 mb-1">Changes</h2>
        <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mb-5">
          What each instruction changed. Rebuild the weekly plan to put a new pillar or goal to work.
        </p>
        {changes.length === 0 ? (
          <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">No change yet.</p>
        ) : (
          <ul className="space-y-3">
            {changes.map((change) => (
              <li key={change.id} className="border-stroke-2 dark:border-stroke-6 rounded-2xl border px-4 py-4">
                <p className="text-tagline-2 text-secondary dark:text-accent font-medium">“{change.instruction}”</p>
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-1">
                  {new Date(change.applied_at).toLocaleDateString('en-GB')}
                </p>
                <dl className="mt-3 space-y-1">
                  {change.diff.map((line, index) => (
                    <div key={`${change.id}-${index}`} className="text-tagline-2">
                      <dt className="text-secondary/60 dark:text-accent/60 inline">{line.field}: </dt>
                      <dd className="inline">
                        {line.before ? (
                          <span className="text-secondary/50 dark:text-accent/50 line-through">{line.before} → </span>
                        ) : null}
                        <span className="text-secondary dark:text-accent">{line.after ?? 'removed'}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
