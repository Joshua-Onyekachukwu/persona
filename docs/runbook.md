# Runbook

## Local setup

```bash
npm install
cp .env.example .env.local   # fill what you have
npm run dev
```

The dev server listens on `http://127.0.0.1:3000`.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run build       # production build
```

Build is the gate. A change that fails it does not ship.

## Environment rules

- `.env.local` is gitignored. It holds real values.
- `.env.example` holds names only. Keep it in sync when a variable is added.
- Vercel holds its own copy. A local change is not a deploy change.
- Never print a secret. Never paste one into a document.

## Supabase

Project ref: `zkcjlfteybumoczyyafn`.

- Apply migrations in order with `supabase db push` or the SQL editor.
- After a migration, check each new table with `select count(*)`.
- Set Auth site URL and redirect URLs before testing login.
- Test RLS with a normal user token, not the service role.

## Git

```bash
git add -A
git commit -m "type(scope): why"
git push
```

Commit types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`.

## Deploy

1. Link the repo to Vercel once.
2. Add environment variables to Production and Preview.
3. Push. Vercel builds.
4. Check the build log, then the live page.
5. If the build fails on a missing variable, add it and redeploy.

## When something breaks

| Symptom | First check |
| --- | --- |
| Build fails on types | `npm run typecheck` locally |
| Page is blank | Browser console, then Vercel runtime logs |
| Login loops | Supabase redirect URLs, cookie domain |
| Agent run stuck | `task_runs.status` and `agent_tool_runs` for the run |
| Platform 401 | Token expiry, then reconnect flow |
| Job never runs | Trigger.dev key, schedule, environment |

## Rotate a key

1. Create the new key in the provider.
2. Update `.env.local` and the Vercel dashboard.
3. Redeploy.
4. Revoke the old key.
5. Note the date in `docs/access-checklist.md`.
