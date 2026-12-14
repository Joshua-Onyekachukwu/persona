// Apply one SQL migration to the Supabase database.
// Usage: node scripts/apply-migration.mjs supabase/migrations/0004_memory_and_drafts.sql
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_DB_PASSWORD from .env.local.
// The direct database host is IPv6 only, so the session pooler is used.
// Never prints the password.

import { readFileSync } from 'node:fs';
import { Client } from 'pg';

const POOLER_HOST = 'aws-1-eu-west-2.pooler.supabase.com';

function loadEnv(path = '.env.local') {
  const env = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) {
      env[match[1]] = match[2].replace(/^"|"$/g, '');
    }
  }
  return env;
}

const file = process.argv[2];
if (!file) {
  console.error('Give the migration file path.');
  process.exit(1);
}

const env = loadEnv();
const ref = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
const password = env.SUPABASE_DB_PASSWORD;
if (!password) {
  console.error('SUPABASE_DB_PASSWORD is missing in .env.local.');
  process.exit(1);
}

const sql = readFileSync(file, 'utf8');
const client = new Client({
  host: POOLER_HOST,
  port: 5432,
  user: `postgres.${ref}`,
  password,
  database: 'postgres',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

try {
  await client.connect();
  await client.query(sql);
  console.log(`Applied ${file}.`);
} catch (error) {
  console.error(`Failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
