# Backups, restore and uptime

How to keep a copy of the data and prove the copy can come back.

## What to back up

- The Supabase Postgres database (`public` and `auth` schemas).
- The server env keys in `.env.local` and Vercel, kept in a password manager. Do not commit them.
- The code: it lives in git and on GitHub.

## Daily backup script

`scripts/backup-data.mjs` writes every `public` table to one JSON file. It uses the same session pooler as the migration script and prints no secret.

```bash
node scripts/backup-data.mjs
node scripts/backup-data.mjs /path/outside/the/repo/persona-backup.json
```

Store the file outside the repository or in a private bucket. The file holds personal data and audit rows, so treat it as a secret. Add `backups/` to `.gitignore`.

## Restore into a fresh project

1. Create a new Supabase project.
2. Run the migrations in order with `node scripts/apply-migration.mjs supabase/migrations/0001_init.sql` and so on to `0008_agent_runtime.sql`. Point `.env.local` at the new project first.
3. Restore the auth users from the Supabase dashboard backup or the SQL dump. `brands.owner_id` points at `auth.users.id`.
4. Restore each table from the JSON file in foreign key order: `profiles`, `brands`, `professional_profiles`, `profile_sources`, `profile_claims`, `memory_items`, `user_goals`, `audience_segments`, `brand_strategies`, `strategy_versions`, `weekly_plans`, `plan_tasks`, `content_items`, `people`, `relationships`, `opportunities`, `approval_requests`, `approval_decisions`, `notifications`, `reports`, `post_metrics`, `brand_settings`, `action_permissions`, `agent_queue`, `research_results`, `agent_changes`, `agent_sessions`, `agent_messages`, `agent_tasks`, `task_runs`, `agent_tool_runs`, `agent_activity`, `audit_logs`, `rate_events`, `connected_accounts`.
5. Check row counts per table against the backup output.
6. Run `npx tsx scripts/check-p11.ts` against the restored project. It uses a temporary brand and deletes it.
7. Check one real account can sign in and see its brand.

Supabase keeps its own daily backups on paid plans. The script is the free-plan fallback.

## Uptime

`GET /api/health` returns 200 when the database answers and 503 when it does not. It reports only a state (`ok`, `configured`, `missing`), never a key. Point an uptime monitor at it.

## Restore drill log

| Date | Result |
| --- | --- |
| 2026-12-15 | Backup script ran and wrote a file with every public table. Restore not run yet: no second Supabase project. |
