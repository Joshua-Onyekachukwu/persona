import { createClient } from '@/lib/supabase/server';

// Exports the rows of one brand as JSON. RLS limits the read to the owner.
// Token columns are never selected.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();

  const { data: brand } = await supabase.from('brands').select('*').eq('id', id).maybeSingle();
  if (!brand) {
    return Response.json({ error: 'Brand not found.' }, { status: 404 });
  }

  const tables = [
    'professional_profiles',
    'profile_sources',
    'profile_claims',
    'memory_items',
    'user_goals',
    'audience_segments',
    'brand_strategies',
    'strategy_versions',
    'weekly_plans',
    'plan_tasks',
    'content_items',
    'people',
    'relationships',
    'opportunities',
    'notifications',
    'reports',
    'post_metrics',
    'brand_settings',
    'action_permissions',
    'agent_queue',
    'agent_activity',
    'agent_changes',
  ];

  const rows: Record<string, unknown> = {};
  for (const table of tables) {
    const { data } = await supabase.from(table).select('*').eq('brand_id', id);
    rows[table] = data ?? [];
  }

  const { data: accounts } = await supabase
    .from('connected_accounts')
    .select('id, platform, handle, scopes, status, paused, expires_at, last_error, last_checked_at, created_at')
    .eq('brand_id', id);
  rows.connected_accounts = accounts ?? [];

  const payload = {
    exported_at: new Date().toISOString(),
    brand,
    rows,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="persona-${id}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
