import type { Db } from '@/lib/supabase/db';

export type MemoryKind = 'fact' | 'preference' | 'boundary' | 'opinion' | 'lesson' | 'interaction' | 'event';

export type MemoryConfidence = 'stated' | 'inferred' | 'measured';

export type MemoryItem = {
  id: string;
  brand_id: string;
  kind: MemoryKind;
  content: string;
  source_id: string | null;
  confidence: MemoryConfidence;
  topics: string[];
  status: 'active' | 'superseded' | 'removed';
  superseded_by: string | null;
  created_at: string;
  updated_at: string;
};

export type NewMemory = {
  kind: MemoryKind;
  content: string;
  sourceId?: string | null;
  confidence?: MemoryConfidence;
  topics?: string[];
};

export type MemoryResult = { item?: MemoryItem; error?: string };

export const memoryKinds: MemoryKind[] = [
  'fact',
  'preference',
  'boundary',
  'opinion',
  'lesson',
  'interaction',
  'event',
];

const columns = 'id, brand_id, kind, content, source_id, confidence, topics, status, superseded_by, created_at, updated_at';

function cleanTopics(topics: string[] | undefined): string[] {
  if (!topics) {
    return [];
  }
  return [...new Set(topics.map((topic) => topic.trim().toLowerCase()).filter(Boolean))].slice(0, 8);
}

// Full-text search first. The trigram-like fallback catches a name or a short
// phrase the English dictionary does not stem. Removed rows never come back.
export async function searchMemory(db: Db, brandId: string, query: string, limit = 20): Promise<MemoryItem[]> {
  const term = query.trim();
  if (!term) {
    return [];
  }

  const { data, error } = await db
    .from('memory_items')
    .select(columns)
    .eq('brand_id', brandId)
    .eq('status', 'active')
    .textSearch('search', term, { type: 'websearch', config: 'english' })
    .limit(limit);

  if (!error && (data ?? []).length > 0) {
    return data as MemoryItem[];
  }

  const { data: fallback } = await db
    .from('memory_items')
    .select(columns)
    .eq('brand_id', brandId)
    .eq('status', 'active')
    .ilike('content', `%${term}%`)
    .limit(limit);

  return (fallback ?? []) as MemoryItem[];
}

export async function listMemory(
  db: Db,
  brandId: string,
  options: { kind?: MemoryKind; limit?: number } = {},
): Promise<MemoryItem[]> {
  let request = db
    .from('memory_items')
    .select(columns)
    .eq('brand_id', brandId)
    .eq('status', 'active')
    .order('updated_at', { ascending: false })
    .limit(options.limit ?? 200);

  if (options.kind) {
    request = request.eq('kind', options.kind);
  }

  const { data } = await request;
  return (data ?? []) as MemoryItem[];
}

// The person's own words are a valid source. A fact that the agent writes
// needs a source link; the caller passes one when it has it.
export async function remember(db: Db, brandId: string, input: NewMemory): Promise<MemoryResult> {
  const content = input.content.trim();
  if (content.length < 8) {
    return { error: 'Use at least 8 characters.' };
  }
  if (content.length > 500) {
    return { error: 'Keep one memory under 500 characters.' };
  }
  if (!memoryKinds.includes(input.kind)) {
    return { error: 'Choose a memory kind.' };
  }

  const topics = cleanTopics(input.topics);
  if (input.kind === 'boundary' && topics.length === 0) {
    return { error: 'Add at least one topic to a boundary, so every draft can check it.' };
  }

  const confidence = input.confidence ?? 'stated';
  if ((input.kind === 'fact' || input.kind === 'opinion') && !input.sourceId && confidence !== 'stated') {
    return { error: 'A fact or an opinion needs a source, or the person’s own words.' };
  }

  const { data, error } = await db
    .from('memory_items')
    .insert({
      brand_id: brandId,
      kind: input.kind,
      content,
      source_id: input.sourceId ?? null,
      confidence,
      topics,
      status: 'active',
    })
    .select(columns)
    .single();

  if (error || !data) {
    return { error: error?.message ?? 'Could not save the memory.' };
  }

  return { item: data as MemoryItem };
}

// A change never deletes history. A removed row leaves retrieval at once and
// the audit row keeps the fact that a removal happened, not the text.
export async function forget(db: Db, brandId: string, memoryId: string): Promise<{ error?: string }> {
  const { error } = await db
    .from('memory_items')
    .update({ status: 'removed' })
    .eq('id', memoryId)
    .eq('brand_id', brandId);

  if (error) {
    return { error: error.message };
  }
  return {};
}

export async function listSupersededMemory(db: Db, brandId: string, limit = 20): Promise<MemoryItem[]> {
  const { data } = await db
    .from('memory_items')
    .select(columns)
    .eq('brand_id', brandId)
    .eq('status', 'superseded')
    .order('updated_at', { ascending: false })
    .limit(limit);

  return (data ?? []) as MemoryItem[];
}

// An edit writes a new row and marks the old row superseded. The old row stays
// in the table with a link to its replacement, so history is never lost.
export async function supersede(
  db: Db,
  brandId: string,
  oldId: string,
  input: NewMemory,
): Promise<MemoryResult> {
  const { data: old } = await db
    .from('memory_items')
    .select('id, status')
    .eq('id', oldId)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (!old) {
    return { error: 'Memory row not found.' };
  }
  if (old.status !== 'active') {
    return { error: 'Only an active memory row can be edited.' };
  }

  const next = await remember(db, brandId, input);
  if (!next.item) {
    return next;
  }

  const { error } = await db
    .from('memory_items')
    .update({ status: 'superseded', superseded_by: next.item.id })
    .eq('id', oldId)
    .eq('brand_id', brandId);

  if (error) {
    // Do not leave two active copies when the old row cannot be marked.
    await db.from('memory_items').delete().eq('id', next.item.id).eq('brand_id', brandId);
    return { error: error.message };
  }

  return next;
}
