// Backs up every table in the public schema to one JSON file.
// Usage: node scripts/backup-data.mjs [output.json]
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_DB_PASSWORD from .env.local.
// Never prints the password or the file contents.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Client } from 'pg';

const POOLER_HOST = 'aws-1-eu-west-2.pooler.supabase.com';

const env = {};
for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) {
    env[match[1]] = match[2].replace(/^"|"$/g, '');
  }
}

const ref = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
const password = env.SUPABASE_DB_PASSWORD;
if (!password) {
  console.error('SUPABASE_DB_PASSWORD is missing in .env.local.');
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const output = resolve(process.argv[2] ?? `backups/persona-${stamp}.json`);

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
  const { rows: tableRows } = await client.query(
    "select tablename from pg_tables where schemaname = 'public' order by tablename",
  );
  const tables = tableRows.map((row) => row.tablename);
  const data = {};
  let rowCount = 0;

  for (const table of tables) {
    const { rows } = await client.query(`select coalesce(json_agg(t), '[]'::json) as rows from public."${table}" t`);
    data[table] = rows[0].rows;
    rowCount += Array.isArray(rows[0].rows) ? rows[0].rows.length : 0;
  }

  const payload = { created_at: new Date().toISOString(), project: ref, tables: data };
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(payload));
  console.log(`Backup written: ${output}`);
  console.log(`Tables: ${tables.length}. Rows: ${rowCount}.`);
} catch (error) {
  console.error(`Backup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
