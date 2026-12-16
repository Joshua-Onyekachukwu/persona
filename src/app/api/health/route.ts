import { createClient } from '@supabase/supabase-js';

// A small uptime check. It reports a state, never a key or a secret value.
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  const checks: Record<string, string> = {
    database: 'not_configured',
    vault: process.env.CREDENTIAL_ENCRYPTION_KEY ? 'configured' : 'missing',
    trigger: process.env.TRIGGER_SECRET_KEY ? 'configured' : 'missing',
    search: process.env.TAVILY_API_KEY ? 'configured' : 'missing',
    model: process.env.OPENROUTER_API_KEY ? 'configured' : 'missing',
  };

  let ok = false;
  if (url && key) {
    const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { error } = await db.from('brands').select('id', { count: 'exact', head: true }).limit(1);
    checks.database = error ? 'error' : 'ok';
    ok = !error;
  }

  return Response.json(
    { ok, checks, time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
