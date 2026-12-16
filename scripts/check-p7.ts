// P7 check. Writes one temporary memory row, proves search finds it, builds
// the draft context, asks the free model for a draft and prints the result,
// then removes the row. It never touches another brand's rows.

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { buildBrandContext } from '../src/lib/agent/context';
import { buildDraftFromRows, buildDraftWithModel, checkDraft } from '../src/lib/agent/draft';
import { searchMemory, supersede } from '../src/lib/agent/memory';
import type { Db } from '../src/lib/supabase/db';

const env: Record<string, string> = {};
for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) {
    env[match[1]] = match[2].replace(/^"|"$/g, '');
  }
}

Object.assign(process.env, env);

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
}) as unknown as Db;

const brandId = '72509da4-7dea-4b23-ab5e-a84004c61bd4';
const phrase = 'Persona remembers the zebra crossing lesson from the beta week';
let memoryId: string | null = null;
let newMemoryId: string | null = null;

async function main() {
try {
  const { data: brand } = await db.from('brands').select('id, name').eq('id', brandId).maybeSingle();
  if (!brand) {
    throw new Error('Brand not found.');
  }

  const { data: row, error } = await db
    .from('memory_items')
    .insert({
      brand_id: brandId,
      kind: 'lesson',
      content: phrase,
      topics: ['ai engineering', 'persona'],
      confidence: 'stated',
    })
    .select('id')
    .single();
  if (error || !row) {
    throw new Error(error?.message ?? 'Memory insert failed.');
  }
  memoryId = row.id as string;

  const found = await searchMemory(db, brandId, 'zebra crossing lesson');
  console.log(`search: ${found.length} row(s); exact phrase found: ${found.some((item) => item.id === memoryId)}`);

  const context = await buildBrandContext(db, brandId, 'draft', {
    topic: 'ai engineering',
    taskBrief: 'Write about the lesson from the beta week.',
    platform: 'linkedin',
  });
  if (!context) {
    throw new Error('Context is null.');
  }
  console.log(
    `context: ${context.claims.length} claims, ${context.memories.length} memories, ${context.boundaries.length} boundaries`,
  );

  const generated = await buildDraftWithModel(context, {
    taskTitle: 'One lesson from the beta week',
    taskBrief: 'Write one short LinkedIn post about the lesson from the beta week.',
    platform: 'linkedin',
    previousBodies: [],
  });

  if (!generated) {
    console.log('model: no answer (null). Trying the row fallback.');
  } else {
    console.log(`model draft (${generated.body.length} chars):\n${generated.body}`);
    console.log(`refs: ${generated.refs.map((ref) => `${ref.type}:${ref.text}`).join(' | ') || 'none'}`);
    for (const check of generated.checks) {
      console.log(`check ${check.ok ? 'pass' : 'FAIL'} ${check.id}: ${check.detail}`);
    }
    console.log(`cites a memory row: ${generated.refs.some((ref) => ref.id === memoryId)}`);
  }

  const fallback = buildDraftFromRows(context, {
    taskTitle: 'One lesson from the beta week',
    taskBrief: 'Write one short LinkedIn post about the lesson from the beta week.',
    platform: 'linkedin',
    previousBodies: [],
  });
  if (fallback) {
    console.log(`fallback draft (${fallback.source}, ${fallback.body.length} chars): ${fallback.body}`);
    console.log(`fallback cites the memory row: ${fallback.refs.some((ref) => ref.id === memoryId)}`);
    console.log(`fallback checks pass: ${fallback.checks.every((check) => check.ok)}`);
  } else {
    console.log('fallback: no saved row to copy.');
  }

  // Edit must write a new row and keep the old row as superseded.
  const edited = await supersede(db, brandId, memoryId, {
    kind: 'lesson',
    content: 'Persona remembers the zebra crossing lesson from the beta week, edited.',
    topics: ['ai engineering', 'persona'],
    confidence: 'stated',
  });
  if (!edited.item) {
    throw new Error(edited.error ?? 'Supersede failed.');
  }
  newMemoryId = edited.item.id;
  const { data: oldRow } = await db.from('memory_items').select('status, superseded_by').eq('id', memoryId).maybeSingle();
  const foundOld = await searchMemory(db, brandId, 'zebra crossing lesson');
  const foundNew = await searchMemory(db, brandId, 'edited');
  console.log(
    `edit: old status=${oldRow?.status}, points to new=${oldRow?.superseded_by === newMemoryId}; old row in search=${foundOld.some((item) => item.id === memoryId)}; new row in search=${foundNew.some((item) => item.id === newMemoryId)}`,
  );

  // The number check must fail on an unsourced figure.
  const failing = checkDraft({
    body: 'We grew revenue by 412 percent in one week.',
    platform: 'linkedin',
    refs: [],
    context,
    previousBodies: [],
  });
  console.log(`synthetic check: ${failing.map((check) => `${check.id}=${check.ok}`).join(' ')}`);
} finally {
  if (memoryId || newMemoryId) {
    const ids = [memoryId, newMemoryId].filter(Boolean) as string[];
    const { error } = await db.from('memory_items').delete().in('id', ids);
    console.log(error ? `cleanup failed: ${error.message}` : `removed temporary memory ${ids.length} row(s).`);
  }
}
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
