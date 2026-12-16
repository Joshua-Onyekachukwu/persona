import type { Db } from '@/lib/supabase/db';

export type StrategyInput = {
  positioning?: string | null;
  pillars: string[];
  cadence: 'light' | 'steady' | 'heavy';
  note?: string | null;
};

export type StrategyVersion = {
  id: string;
  brand_id: string;
  version: number;
  positioning: string | null;
  pillars: string[];
  cadence: { level?: string } | null;
  note: string | null;
  created_at: string;
};

export type Strategy = {
  brand_id: string;
  positioning: string | null;
  pillars: string[];
  cadence: { level?: string } | null;
  version: number;
  updated_at: string;
};

function cleanPillars(pillars: string[]): string[] {
  return [...new Set(pillars.map((item) => item.trim()).filter(Boolean))].slice(0, 5);
}

// Saves the strategy as a new version. The old row is copied into
// strategy_versions first, so a change never loses the version it replaced.
export async function saveStrategyVersioned(
  db: Db,
  brandId: string,
  input: StrategyInput,
  changedBy?: string | null,
): Promise<{ strategy?: Strategy; error?: string }> {
  const pillars = cleanPillars(input.pillars);
  const { data: existing } = await db
    .from('brand_strategies')
    .select('id, positioning, pillars, cadence, version')
    .eq('brand_id', brandId)
    .maybeSingle();

  if (existing) {
    const { error: versionError } = await db.from('strategy_versions').upsert(
      {
        brand_id: brandId,
        version: Number(existing.version ?? 1),
        positioning: existing.positioning ?? null,
        pillars: existing.pillars ?? [],
        cadence: existing.cadence ?? {},
        note: input.note ?? null,
        changed_by: changedBy ?? null,
      },
      { onConflict: 'brand_id,version', ignoreDuplicates: true },
    );
    if (versionError) {
      return { error: versionError.message };
    }
  }

  const nextVersion = existing ? Number(existing.version ?? 1) + 1 : 1;
  const row = {
    brand_id: brandId,
    positioning: input.positioning ?? null,
    pillars,
    cadence: { level: input.cadence },
    version: nextVersion,
  };

  const { data, error } = await db
    .from('brand_strategies')
    .upsert(row, { onConflict: 'brand_id' })
    .select('brand_id, positioning, pillars, cadence, version, updated_at')
    .single();

  if (error || !data) {
    return { error: error?.message ?? 'Could not save the strategy.' };
  }

  return { strategy: data as Strategy };
}

export async function listStrategyVersions(db: Db, brandId: string, limit = 20): Promise<StrategyVersion[]> {
  const { data } = await db
    .from('strategy_versions')
    .select('id, brand_id, version, positioning, pillars, cadence, note, created_at')
    .eq('brand_id', brandId)
    .order('version', { ascending: false })
    .limit(limit);
  return (data ?? []) as StrategyVersion[];
}
