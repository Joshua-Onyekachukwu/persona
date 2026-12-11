# Access checklist

Ask for a credential only when its phase starts. Never send a secret in chat; put it in `.env.local` or the Vercel dashboard.

## Have

| Item | Where it lives |
| --- | --- |
| Supabase project URL and publishable key | `.env.local` |
| Supabase secret key and service role JWT | `.env.local` |
| Supabase JWKS URL | `.env.local` |
| Supabase database password | `.env.local` |
| Vercel access token | `.env.local` |
| GitHub repository | `Joshua-Onyekachukwu/persona` |

## Needed for P0 to P2

| Item | Why | Who |
| --- | --- | --- |
| Vercel project linked to the repo | Deploys and previews | Owner or agent with the token |
| Supabase Auth settings: site URL and redirect URLs | Login works | Agent through the dashboard or MCP |
| `CREDENTIAL_ENCRYPTION_KEY` | Generate 32 random bytes, base64 | Agent can generate and store locally |

## Needed for P5 to P7

| Item | Why |
| --- | --- |
| `OPENROUTER_API_KEY` | Drafts, planning, evaluation |
| Model IDs for fast and reasoning use | Cost and quality control |
| `TAVILY_API_KEY` | Research and people discovery |

## Needed for P8

| Item | Why | Lead time |
| --- | --- | --- |
| X developer app, OAuth 2.0 client, write access | Publish posts | Days |
| X paid tier for search (optional) | Discovery on X | Immediate, about $200/mo |
| LinkedIn developer app with Share on LinkedIn | Publish member posts | Days to weeks |
| GitHub OAuth app | Read profile and repos | Minutes |

## Needed for P9 and P10

| Item | Why |
| --- | --- |
| `TRIGGER_SECRET_KEY` | Background jobs |
| `RESEND_API_KEY` and a verified sender domain | Email |
| `SENTRY_DSN` | Error tracking |
| `NEXT_PUBLIC_POSTHOG_KEY` | Analytics |

## Rules

1. One variable per purpose. No shared keys between environments.
2. Rotate the service role key if it is ever pasted into a document that leaves the machine.
3. A credential that is not used yet stays empty. Empty means the feature is off, not mocked.
4. Record the date and owner of each grant in this file when it arrives.
