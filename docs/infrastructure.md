# Infrastructure and integrations

## Services

| Service | Job | Plan | State |
| --- | --- | --- | --- |
| Supabase | Postgres, Auth, Storage | Free, then Pro at $25/mo | Migration 0001 applied, auth live |
| Vercel | Hosting, previews | Hobby for review, Pro at $20/mo | Live at https://persona-smm.vercel.app |
| OpenRouter | Model calls | Pay as you go | Key set; account has no credits, free model in use |
| Trigger.dev | Background jobs | Free tier, then $10/mo | Installed, project `proj_afxqwjiiaamzzmsdevbx`; dev worker runs `persona-check`. Production key pending |
| Tavily | Web search for research | Free tier, then paid | Key set; live search verified |
| Sentry | Error tracking | Free tier | Key pending |
| PostHog | Product analytics | Free tier | Key pending |
| Resend | Transactional email | Free tier | Key pending |
| GitHub | Source, CI | Free | Repo live |

No dependency is added before its key exists. A missing key disables the feature, it does not fake it.

## Environments

| Name | Purpose | Supabase | Jobs |
| --- | --- | --- | --- |
| Local | Development | Same project, real data only for test users | Inline, off by default |
| Preview | Vercel pull requests | Same project, preview prefix on records | Off |
| Production | Live site | Same project | On |

One Supabase project is enough for v1. A second project can come later for staging.

## Environment variables

Names only. Values live in `.env.local` locally and in the Vercel dashboard for deploys.

| Name | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | both | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | both | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | both | Legacy alias of the same key |
| `SUPABASE_SECRET_KEY` | server | Bypasses RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | server | JWT form of the secret key |
| `SUPABASE_JWKS_URL` | server | Token verification |
| `SUPABASE_DB_PASSWORD` | server | Migrations only |
| `NEXT_PUBLIC_APP_URL` | both | Canonical URL |
| `CREDENTIAL_ENCRYPTION_KEY` | server | AES-256-GCM key, base64, 32 bytes |
| `OPENROUTER_API_KEY` | server | Set in `.env.local` and Vercel |
| `OPENROUTER_MODEL_FAST` | server | `nvidia/nemotron-3-ultra-550b-a55b:free` until credits exist |
| `OPENROUTER_MODEL_REASONING` | server | Same free model until credits exist |
| `TAVILY_API_KEY` | server | Set in `.env.local` and Vercel; CLI auth uses the same key |
| `TRIGGER_SECRET_KEY` | server | Jobs |
| `RESEND_API_KEY` | server | Email |
| `SENTRY_DSN` | both | Errors |
| `NEXT_PUBLIC_POSTHOG_KEY` | both | Analytics |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | server | After app approval |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | server | After app approval |

## Platform reality

These facts shape the product. They are checked against each platform's documentation and must be rechecked before a release.

### X

- Posting needs a developer app with write access. The free tier allows a small number of posts per month.
- Search needs a paid tier (Basic, about $200/mo).
- Automated likes, bulk follows and unsolicited DMs are not supported.
- Automated replies need prior written approval from X.

### LinkedIn

- Member posts need the `w_member_social` scope and the Share on LinkedIn product.
- Connections, messaging and people search are not available to third-party apps.

### Scope decision

Persona supports X and LinkedIn only. GitHub is not a publishing surface for this product, so it is out of the integration list, the numbers and the copy.

## Where an API is closed

Persona prepares a draft and a manual handoff. The UI shows the text, a copy button and a link to the platform composer. The record stores `manual_handoff`. The product never uses a browser bot to do what the API forbids.

## Deploy

The repo is linked to the Vercel project `persona`. A push to `main` builds and deploys.

1. The framework preset is Next.js and Node is 24.x.
2. Production variables are set in the Vercel dashboard: app URL, Supabase URL, publishable key, secret key and JWKS URL.
3. Vercel Authentication is off, so the site is public.
4. Auth redirect URLs point at `127.0.0.1:3000` for local work and the production URL. Add the custom domain when it exists.

## Cost at v1

| Item | Monthly |
| --- | --- |
| Supabase | $0 to $25 |
| Vercel | $0 to $20 |
| OpenRouter | $10 to $40 |
| Trigger.dev | $0 to $10 |
| Tavily | $0 to $30 |
| X API Basic (optional) | $200 |
| Total without X | $10 to $125 |

X's paid search tier is the largest single cost. The product must work without it: manual search and handoff stay available.
