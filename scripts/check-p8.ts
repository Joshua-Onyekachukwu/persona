// P8 check. Creates a temporary brand, runs one live Tavily search and one
// people search, prints the sources and the shortlist, then deletes the brand.

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import {
  findPeople,
  listPeople,
  peopleFromResults,
  readPillarWatches,
  runPillarWatch,
  savePersonStage,
  searchTopic,
} from '../src/lib/agent/research';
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

async function main() {
  const { data: real } = await db
    .from('brands')
    .select('owner_id')
    .eq('id', '72509da4-7dea-4b23-ab5e-a84004c61bd4')
    .maybeSingle();
  if (!real) {
    throw new Error('Real brand not found.');
  }

  const { data: temp, error } = await db
    .from('brands')
    .insert({
      owner_id: real.owner_id,
      name: 'P8 temporary check',
      slug: `p8-check-${Date.now()}`,
      kind: 'personal',
    })
    .select('id')
    .single();
  if (error || !temp) {
    throw new Error(error?.message ?? 'Temporary brand failed.');
  }
  const brandId = temp.id as string;
  console.log(`temporary brand: ${brandId}`);

  try {
    const parsed = peopleFromResults([
      { title: 'Dana Lee (@danalee) / X', url: 'https://x.com/danalee', content: 'Writes about AI', score: 1, publishedDate: null },
      { title: 'Sam - Engineer | LinkedIn', url: 'https://www.linkedin.com/in/sam-engineer/', content: 'Builds tools', score: 1, publishedDate: null },
      { title: 'A post', url: 'https://x.com/someone/status/123', content: 'not a profile', score: 1, publishedDate: null },
      { title: 'Home', url: 'https://x.com/home', content: 'not a profile', score: 1, publishedDate: null },
    ]);
    console.log(`parser: ${parsed.map((person) => `${person.platform}:${person.name}`).join(' | ')}`);

    const topic = 'AI engineering';
    const search = await searchTopic(db, brandId, topic, 8);
    console.log(`search error: ${search.error ?? 'none'}; results: ${search.results.length}; cached: ${search.cached}`);
    for (const result of search.results.slice(0, 3)) {
      console.log(`- ${result.title} (${result.url})`);
    }

    const second = await searchTopic(db, brandId, topic, 8);
    console.log(`second search cached: ${second.cached}`);

    const found = await findPeople(db, brandId, topic);
    console.log(`people error: ${found.error ?? 'none'}; saved: ${found.saved.length}; skipped: ${found.skipped}`);
    for (const person of found.saved) {
      console.log(
        `* ${person.name} [${person.platform}] ${person.profile_url} — ${(person.reason ?? '').slice(0, 70)}`,
      );
    }

    const complete = found.saved.filter((person) => person.profile_url && person.reason && person.reason.length > 10);
    console.log(`rows with a source and a reason: ${complete.length}`);

    // Shortlist stage and next step.
    const firstPerson = found.saved[0];
    if (firstPerson) {
      const stageResult = await savePersonStage(db, brandId, firstPerson.id, {
        stage: 'contacted',
        nextStep: 'Reply to her latest post',
      });
      const updated = await savePersonStage(db, brandId, firstPerson.id, {
        stage: 'warm',
        nextStep: 'Ask for a short call next week',
      });
      const listed = await listPeople(db, brandId);
      const row = listed.find((person) => person.id === firstPerson.id);
      console.log(
        `stage: save1 error=${stageResult.error ?? 'none'}, save2 error=${updated.error ?? 'none'}; listed stage=${row?.stage}, next step=${row?.next_step}; rows=${listed.length}`,
      );
      const bad = await savePersonStage(db, brandId, '00000000-0000-0000-0000-000000000000', { stage: 'found' });
      console.log(`stage for a missing person rejected: ${Boolean(bad.error)}`);
    }

    // Topic watch: one query per pillar per day.
    await db.from('brand_strategies').insert({ brand_id: brandId, pillars: ['AI engineering'], cadence: { level: 'steady' } });
    const firstWatch = await runPillarWatch(db, brandId, 5);
    console.log(
      `watch run 1: ${firstWatch.watches.length} pillar(s), searched=${firstWatch.searched}, cached=${firstWatch.cached}, error=${firstWatch.error ?? 'none'}`,
    );
    const secondWatch = await runPillarWatch(db, brandId, 5);
    console.log(
      `watch run 2 same day: searched=${secondWatch.searched}, cached=${secondWatch.cached}`,
    );
    const cachedWatch = await readPillarWatches(db, brandId);
    console.log(
      `watch page read: ${cachedWatch.map((watch) => `${watch.pillar}=${watch.results.length}`).join(', ')}`,
    );
  } finally {
    const { error: deleteError } = await db.from('brands').delete().eq('id', brandId);
    console.log(deleteError ? `cleanup failed: ${deleteError.message}` : `deleted temporary brand ${brandId} and its rows.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
