// Creates or resets one test account and brand with memory and people rows,
// for a browser check of the new pages. Usage: node scripts/seed-ui-check.mjs
// Cleanup: node scripts/seed-ui-check.mjs cleanup

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const email = 'persona.p7@example.com';
const password = 'PersonaP7Check123!';

const { data: list } = await supabase.auth.admin.listUsers({ perPage: 200 });
const existingUser = list.users.find((row) => row.email === email);

if (process.argv[2] === 'cleanup') {
  if (existingUser) {
    const { error } = await supabase.auth.admin.deleteUser(existingUser.id);
    console.log('deleted test user', error ? error.message : 'ok');
  }
  process.exit(0);
}

let userId = existingUser?.id;
if (!userId) {
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(error.message);
  userId = data.user.id;
} else {
  await supabase.auth.admin.updateUserById(userId, { password });
}

const { data: oldBrands } = await supabase.from('brands').select('id, name').eq('owner_id', userId);
console.log('brands before reset:', oldBrands);
if (oldBrands?.length) {
  await supabase.from('brands').delete().eq('owner_id', userId);
}

const { data: brand, error: brandError } = await supabase
  .from('brands')
  .insert({ owner_id: userId, name: 'Check — Learning', slug: 'check-learning' })
  .select('id')
  .single();
if (brandError) throw new Error(brandError.message);

await supabase.from('professional_profiles').insert({
  brand_id: brand.id,
  summary: 'Engineer who writes about AI systems and developer tools.',
  voice_notes: 'Short sentences. No emoji. No politics.',
});

await supabase.from('brand_strategies').insert({
  brand_id: brand.id,
  positioning: 'I explain how AI systems reach production.',
  pillars: ['AI engineering', 'developer tools'],
  cadence: { level: 'steady' },
});

await supabase.from('user_goals').insert({
  brand_id: brand.id,
  title: 'Reach 2,000 relevant followers',
  metric: 'followers',
  status: 'active',
});

await supabase.from('audience_segments').insert({
  brand_id: brand.id,
  name: 'AI engineers',
  description: 'Builders who ship model features.',
  keywords: ['rag', 'evals', 'agents'],
});

await supabase.from('profile_sources').insert({
  brand_id: brand.id,
  kind: 'text',
  title: 'CV notes',
  raw_text: 'Lead engineer on the billing platform, 2021 to 2024.',
});

const { data: source } = await supabase
  .from('profile_sources')
  .select('id')
  .eq('brand_id', brand.id)
  .maybeSingle();

await supabase.from('profile_claims').insert({
  brand_id: brand.id,
  source_id: source.id,
  claim: 'Cut invoice errors by 40 percent with a billing migration.',
  category: 'win',
  status: 'accepted',
});

await supabase.from('memory_items').insert([
  {
    brand_id: brand.id,
    kind: 'preference',
    content: 'No emoji. Short sentences. No politics.',
    topics: ['style'],
    confidence: 'stated',
    source_id: null,
  },
  {
    brand_id: brand.id,
    kind: 'boundary',
    content: 'Do not post about my current employer.',
    topics: ['employer'],
    confidence: 'stated',
  },
  {
    brand_id: brand.id,
    kind: 'lesson',
    content: 'Threads about migrations get replies; quote posts do not.',
    topics: ['migrations'],
    confidence: 'measured',
  },
  {
    brand_id: brand.id,
    kind: 'fact',
    content: 'Lead engineer on the billing platform, 2021 to 2024.',
    topics: ['billing'],
    confidence: 'stated',
    source_id: source.id,
  },
]);

await supabase.from('people').insert([
  {
    brand_id: brand.id,
    name: 'Chip Huyen',
    handle: 'chiphuyen',
    platform: 'linkedin',
    profile_url: 'https://www.linkedin.com/in/chiphuyen',
    source_url: 'https://www.linkedin.com/in/chiphuyen',
    reason: 'Writes about ML and AI systems in production.',
    topic: 'ai engineering',
  },
  {
    brand_id: brand.id,
    name: 'Carly Taylor',
    handle: 'carly-taylor-data',
    platform: 'linkedin',
    profile_url: 'https://www.linkedin.com/in/carly-taylor-data',
    source_url: 'https://www.linkedin.com/in/carly-taylor-data',
    reason: 'Builds AI systems and teaches people how to do the same.',
    topic: 'ai engineering',
  },
]);

console.log('USER', email, password);
console.log('BRAND', brand.id);
