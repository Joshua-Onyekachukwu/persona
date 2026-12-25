# Infrastructure and integrations

## Services

| Service | Job | Plan | State |
| --- | --- | --- | --- |
| Supabase | Postgres, Auth, Storage | Free, then Pro at $25/mo | Migration 0001 applied, auth live |
| Vercel | Hosting, previews | Hobby for review, Pro at $20/mo | Live at https://persona-smm.vercel.app |
| OpenRouter | Model calls | Pay as you go | Key set; account has no credits, free model in use |
| Trigger.dev | Background jobs | Free tier, then $10/mo | Installed, project `proj_frdruycwigupvgpvswaf`; dev worker runs `persona-check`, `queue-drain` and `scheduled-tick`; production env vars set; prod deploy blocked by the card check |
| Tavily | Web search for research | Free tier, then paid | Key set; live search verified |
| Sentry | Error tracking | Free tier | On hold (owner decision, 2026-12-25) |
| PostHog | Product analytics | Free tier | On hold (owner decision, 2026-12-25) |
| Resend | Transactional email | Free tier | On hold (owner decision, 2026-12-25) |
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
| `NEXT_PUBLIC_APP_URL` | both | Canonical URL. Vercel production set to `https://persona-smm.vercel.app` on 2026-12-25; `.env.local` uses `http://127.0.0.1:3000` |
| `CREDENTIAL_ENCRYPTION_KEY` | server | AES-256-GCM key, base64, 32 bytes |
| `OPENROUTER_API_KEY` | server | Set in `.env.local` and Vercel |
| `OPENROUTER_MODEL_FAST` | server | `nvidia/nemotron-3-ultra-550b-a55b:free` until credits exist |
| `OPENROUTER_MODEL_REASONING` | server | Same free model until credits exist |
| `TAVILY_API_KEY` | server | Set in `.env.local` and Vercel; CLI auth uses the same key |
| `TRIGGER_SECRET_KEY` | server | Jobs. Dev worker key in `.env.local`; production key pending (create it after the prod deploy and add it to Vercel) |
| `TRIGGER_PROJECT_REF` | local | `proj_frdruycwigupvgpvswaf`; also in `trigger.config.ts` |
| `RESEND_API_KEY` | server | On hold (deferred by owner); leave empty |
| `SENTRY_DSN` | both | On hold (deferred by owner); leave empty |
| `NEXT_PUBLIC_POSTHOG_KEY` | both | On hold (deferred by owner); leave empty |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | server | Set in `.env.local` and Vercel on 2026-12-25; callback URL added in the X app |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | server | Set in `.env.local` and Vercel on 2026-12-25; callback URL added; app owned by a company page |
| `X_BEARER_TOKEN`, `X_ACCESS_TOKEN`, `X_REFRESH_TOKEN` | local | Optional manual X API check tokens in `.env.local` only; the app does not read them |

Sentry, PostHog and Resend are on hold for now (owner decision, 2026-12-25). Their keys stay empty and the features stay off. No code or copy claims they are active.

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
- An app owned by a company page can publish as the member who authorizes it with `w_member_social`. Posting as the company page needs `w_organization_social` and Community Management API approval; not in v1.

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

## Trigger.dev

- Project: `proj_frdruycwigupvgpvswaf`, config in `trigger.config.ts`, tasks in `src/trigger/` (`persona-check`, `queue-drain`, `scheduled-tick`).
- `@trigger.dev/sdk` and `@trigger.dev/build` are pinned to `4.9.10` to match the CLI.
- Dev worker: `npx trigger.dev@latest dev`. The Development API key is in `TRIGGER_SECRET_KEY` (`.env.local`). Set `TRIGGER_ACCESS_TOKEN` to the same key to skip the browser login.
- On 2026-12-25 the dev worker was ready on branch `default` and `persona-check` completed in project `proj_frdruycwigupvgpvswaf`.
- Production worker environment variables (Supabase, encryption key, OpenRouter, Tavily, X and LinkedIn) were set with `npx trigger.dev@latest env set --env prod` on 2026-12-25.
- `npx trigger.dev@latest deploy --env prod` built and uploaded the code on 2026-12-25, then stopped at billing: org `ORQ8` needs a card on file to unlock the free tier deploy credits. Add the card, deploy again, then create a Production key for Vercel `TRIGGER_SECRET_KEY`.
- The onboarding page sets `maxDuration = 60`; link reading stops at 15 s and the model at 25 s, so the server action fits inside the Vercel limit.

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
