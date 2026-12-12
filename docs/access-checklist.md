# Access checklist

Ask for a credential only when its phase starts. Never send a secret in chat; put it in `.env.local` or the Vercel dashboard.

## Have

| Item | Where it lives |
| --- | --- |
| Supabase project URL and publishable key | `.env.local` and Vercel |
| Supabase secret key and service role JWT | `.env.local` and Vercel |
| Supabase JWKS URL | `.env.local` and Vercel |
| Supabase database password | `.env.local` |
| Vercel access token and project `persona` | `.env.local`, GitHub linked |
| GitHub repository | `Joshua-Onyekachukwu/persona` |
| Database migration 0001 | Applied to the Supabase project |
| `OPENROUTER_API_KEY`, both model names | `.env.local` and Vercel, 2026-12-12. Key valid; account has no credits |
| `TAVILY_API_KEY` | `.env.local`, Vercel and the `tvly` CLI, 2026-12-12. Live search verified |

## Missing, needed now

These block real planning and content. Nothing is mocked in their place.

| Item | Why | Effort |
| --- | --- | --- |
| OpenRouter credits | Paid model for drafts and plans | Minutes, card payment |
| X developer app | Publish, follow | Days, review by X |
| LinkedIn developer app | Member posts | Days to weeks |

## Missing, needed for publishing

| Item | Why | Lead time |
| --- | --- | --- |
| X developer app: OAuth 2.0 client ID and secret, write access | Publish posts and replies | Days, review by X |
| LinkedIn developer app: client ID and secret, Share on LinkedIn product | Publish member posts | Days to weeks, review by LinkedIn |

No GitHub app is needed. Persona supports X and LinkedIn only.

## Missing, needed for background runs and hardening

| Item | Why | Effort |
| --- | --- | --- |
| `TRIGGER_SECRET_KEY` | Weekly job, retries, reports | Minutes, free tier |
| `RESEND_API_KEY` and a verified sender domain | Plan and approval mail | Minutes, then DNS |
| `SENTRY_DSN` | Error tracking | Minutes, free tier |
| `NEXT_PUBLIC_POSTHOG_KEY` | Funnel and product events | Minutes, free tier |

## Can be generated locally

| Item | Note |
| --- | --- |
| `CREDENTIAL_ENCRYPTION_KEY` | 32 random bytes, base64. Needed before the first platform token is stored. |
| `NEXT_PUBLIC_APP_URL` | Set to the production URL, then to the custom domain. |

## Rules

1. One variable per purpose. No shared keys between environments.
2. Rotate the service role key if it is ever pasted into a document that leaves the machine.
3. A credential that is not used yet stays empty. Empty means the feature is off, not mocked.
4. Record the date and owner of each grant in this file when it arrives.
