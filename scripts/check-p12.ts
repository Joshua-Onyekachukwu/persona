// P12 check. Applies "Focus on AI engineering this month" to a test brand,
// then proves the next plan reads the new pillar and that the diff is recorded.

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { applyInstruction, parseInstruction } from '../src/lib/agent/chat';
import { buildBrandContext } from '../src/lib/agent/context';
import { buildPlanFromStrategy, currentWeekStart, loadPlanContext, type SupabaseLike } from '../src/lib/agent/plan';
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

const brandId = process.argv[2] ?? '3d1f342b-8018-4764-bce1-cae3323a37cf';
const topic = process.argv[3] ?? 'RAG evaluations';

async function main() {
  for (const sample of [
    'Focus on AI engineering this month',
    'Stop posting about politics',
    'No emoji please',
    'Goal: 2,000 followers by March',
    'Make it nice',
  ]) {
    console.log(`parse “${sample}” -> ${JSON.stringify(parseInstruction(sample))}`);
  }

  const result = await applyInstruction(db, brandId, `Focus on ${topic} this month`);
  console.log(`reply: ${result.reply}`);
  console.log(`changed: ${result.changed}`);
  for (const line of result.diff) {
    console.log(`diff ${line.field}: ${line.before ?? '(none)'} -> ${line.after}`);
  }

  const context = await buildBrandContext(db, brandId, 'plan');
  if (!context) {
    throw new Error('Context is null.');
  }
  console.log(`plan context pillars: ${context.pillars.join(' | ')}`);
  console.log(`focus memory present: ${context.memories.some((row) => row.content.includes(topic))}`);

  const planContext = await loadPlanContext(db as unknown as SupabaseLike, brandId);
  const plan = buildPlanFromStrategy(planContext, currentWeekStart());
  console.log(`plan tasks: ${plan.tasks.map((task) => task.title).join(' ; ')}`);
  console.log(`a task uses the new pillar: ${plan.tasks.some((task) => task.title.includes('AI engineering'))}`);

  const { data: changes } = await db
    .from('agent_changes')
    .select('instruction, diff')
    .eq('brand_id', brandId)
    .order('applied_at', { ascending: false })
    .limit(1);
  console.log(`recorded change: ${JSON.stringify(changes?.[0])}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
