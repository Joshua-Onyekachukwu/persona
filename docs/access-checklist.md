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
| `CREDENTIAL_ENCRYPTION_KEY` | `.env.local` (2026-12-15) and Vercel (2026-12-25), all three targets |
| X developer app: client ID and secret | `.env.local` and Vercel, 2026-12-25 |
| X bearer token, user access token and refresh token | `.env.local` only, 2026-12-25. Kept for manual API checks; the app uses the OAuth connect flow |
| LinkedIn developer app owned by a company page: client ID and secret | `.env.local` and Vercel, 2026-12-25 |
| Trigger.dev project `proj_frdruycwigupvgpvswaf` API key (Development) | `.env.local`, 2026-12-25. Dev worker connected and `persona-check` completed. Production environment variables set on 2026-12-25 |
| X and LinkedIn callback URLs | Added to the apps by the owner on 2026-12-25: `https://persona-smm.vercel.app/api/accounts/{x,linkedin}/callback` |

## Missing, needed now

These block real planning and content. Nothing is mocked in their place.

| Item | Why | Effort |
| --- | --- | --- |
| OpenRouter credits | Paid model for drafts and plans | Minutes, card payment |
| X app attached to a Project | X API v2 still returned 403 on 2026-12-25 after the callback URL was added: keys and tokens must come from an app attached to a Project in the X developer portal | Minutes, owner only |

## Publishing keys present, live test pending

| Item | State |
| --- | --- |
| X OAuth 2.0 callback URL | Added on 2026-12-25 (`https://persona-smm.vercel.app/api/accounts/x/callback` and the local URL). Connect a test account once the app is attached to a Project |
| X app write access and OAuth 2.0 scopes | Confirm `tweet.read tweet.write users.read offline.access` and that the app is attached to a Project |
| LinkedIn callback URL and products | Added on 2026-12-25; confirm Share on LinkedIn and Sign In with LinkedIn using OpenID Connect |
| LinkedIn company page posting | Not in v1. The app posts as the member who authorizes it (`w_member_social`). Posting as the page needs `w_organization_social` and Community Management API approval |

No GitHub app is needed. Persona supports X and LinkedIn only.

## Missing, needed for background runs

| Item | Why | Effort |
| --- | --- | --- |
| Trigger.dev card verification | Production deploy is blocked: org `ORQ8` needs a card on file to unlock the free tier deploy credits. Add it at https://cloud.trigger.dev/orgs/orq8-78f1/select-plan/card, then run `npx trigger.dev@latest deploy --env prod` | Minutes, owner only |
| `TRIGGER_SECRET_KEY` (Production) | Put it in Vercel production after the deploy, so `/api/health` shows Trigger configured and the app can trigger tasks | Minutes |

The production worker environment variables are set on 2026-12-25 (Supabase, encryption key, OpenRouter, Tavily, X and LinkedIn).

## On hold for now (owner decision, 2026-12-25)

| Item | Note |
| --- | --- |
| `RESEND_API_KEY` and a verified sender domain | Weekly mail and password reset mail stay off |
| `SENTRY_DSN` | Error tracking stays off |
| `NEXT_PUBLIC_POSTHOG_KEY` | Product analytics stays off |

## Can be generated locally

| Item | Note |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Set to the production URL, then to the custom domain. |

## Rules

1. One variable per purpose. No shared keys between environments.
2. Rotate the service role key if it is ever pasted into a document that leaves the machine.
3. A credential that is not used yet stays empty. Empty means the feature is off, not mocked.
4. Record the date and owner of each grant in this file when it arrives.
