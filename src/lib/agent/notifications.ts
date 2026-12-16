import type { Db } from '@/lib/supabase/db';

export type NotificationKind = 'info' | 'approval' | 'failure' | 'report' | 'account';

export type NotificationRow = {
  id: string;
  brand_id: string;
  kind: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
};

// A notice with a dedupe key is written once per brand and key. A repeated
// event updates nothing and does not reset read_at.
export async function notify(
  db: Db,
  brandId: string,
  input: { kind?: NotificationKind; title: string; body?: string | null; dedupeKey?: string },
): Promise<{ id?: string; error?: string }> {
  const row = {
    brand_id: brandId,
    kind: input.kind ?? 'info',
    title: input.title.slice(0, 200),
    body: input.body ? input.body.slice(0, 600) : null,
  };

  if (input.dedupeKey) {
    const { data, error } = await db
      .from('notifications')
      .upsert({ ...row, dedupe_key: input.dedupeKey }, { onConflict: 'brand_id,dedupe_key', ignoreDuplicates: true })
      .select('id')
      .maybeSingle();
    if (error) {
      return { error: error.message };
    }
    return { id: (data?.id as string | undefined) ?? undefined };
  }

  const { data, error } = await db.from('notifications').insert(row).select('id').single();
  if (error) {
    return { error: error.message };
  }
  return { id: data?.id as string };
}

export async function listNotifications(db: Db, brandId: string, limit = 20): Promise<NotificationRow[]> {
  const { data } = await db
    .from('notifications')
    .select('id, brand_id, kind, title, body, read_at, created_at')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as NotificationRow[];
}

export async function markAllRead(db: Db, brandId: string): Promise<{ error?: string }> {
  const { error } = await db
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('brand_id', brandId)
    .is('read_at', null);
  return error ? { error: error.message } : {};
}
