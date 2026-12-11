# Security

## Secrets

- Real values live in `.env.local` (gitignored) and in the Vercel dashboard.
- The Supabase service role key and `CREDENTIAL_ENCRYPTION_KEY` are server-only. A client component must never import the service client.
- If a key is exposed, rotate it at the provider, update both environments, redeploy, then revoke the old key.

## Access control

- Supabase Auth with cookies set by `@supabase/ssr`.
- Every user-owned table has Row Level Security enabled and a policy that calls `owns_brand(brand_id)`.
- Server code filters by `brand_id` as well. RLS is the second line, not the only line.
- Admin and job code uses the service role through one guarded module.

## Tokens

- Platform tokens are encrypted with AES-256-GCM before they touch the database.
- The key comes from `CREDENTIAL_ENCRYPTION_KEY`, 32 bytes, base64.
- Each record stores ciphertext, IV and auth tag in separate columns.
- A decrypt failure marks the account `needs_reconnect`. It never returns partial data.

## Input

- All request bodies are validated with a schema before use.
- The agent's tool input is validated the same way as user input.
- Model output is never trusted as a command or SQL. It is data.

## Public actions

- No publish path exists without an approval decision or a matching autonomy rule.
- Every decision, policy change and token change writes an `audit_logs` row.

## Reporting a problem

Send a private message to the repository owner. Do not open a public issue for a live vulnerability.
