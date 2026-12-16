import { createClient } from '@supabase/supabase-js';
import type { Db } from '@/lib/supabase/db';

export type AuditInput = {
  brand_id: string;
  action: string;
  target?: string | null;
  actor?: string;
  metadata?: Record<string, unknown>;
};

let cached: Db | null = null;

// audit_logs is write-once and read-only for the owner, so writes use the
// service role. The client is built from server env only.
export function auditDb(): Db | null {
  if (cached) {
    return cached;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  cached = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as unknown as Db;
  return cached;
}

export async function writeAudit(row: AuditInput): Promise<{ error?: string }> {
  const db = auditDb();
  if (!db) {
    return { error: 'Audit store is not configured.' };
  }
  const { error } = await db.from('audit_logs').insert({
    actor: row.actor ?? 'user',
    brand_id: row.brand_id,
    action: row.action,
    target: row.target ?? null,
    metadata: row.metadata ?? {},
  });
  if (error) {
    console.error('audit log failed', error.message);
    return { error: error.message };
  }
  return {};
}
