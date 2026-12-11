# Readiness assessment

Checked on 2026-12-11 against the repository and the accounts shared so far.

## Summary

| Question | Answer |
| --- | --- |
| Can the landing page build and deploy? | Yes. `npm run build` passes, and the site is live at https://persona-smm.vercel.app. |
| Can auth start? | Yes. Supabase project and keys exist. Auth settings still need the site URL. |
| Can the agent start? | Partly. Schema and UI are not written, and no model key exists yet. |
| Can it publish? | No. No platform app is registered. Draft and handoff only. |
| Can it run in the background? | Not yet. No Trigger.dev key. |
| Is there fake data in the product? | No. The one preview panel is labelled as example data. |

## By phase

| Phase | Blocked by | Ready when |
| --- | --- | --- |
| P0 Foundation | Nothing | Done |
| P1 Design system | Nothing | Next task |
| P2 Auth and brands | Auth redirect URLs | Site URL set in Supabase |
| P3 Profile | P2 | — |
| P4 Memory | P3 | — |
| P5 Strategy | OpenRouter key | Key and model IDs |
| P6 Planning | P5 | — |
| P7 Content | P6 | — |
| P8 Platforms | Developer apps | X and LinkedIn approval |
| P9 Jobs | Trigger.dev key, P7 | Key |
| P10 Hardening | Sentry, PostHog, Resend keys | Keys |

## Verified facts

- `npm install` completes with npm. `bun install` failed to resolve packages on this machine, so npm is the package manager here.
- `npm run typecheck` passes with no errors.
- `npm run build` passes. Routes: `/` and `/_not-found`, both static.
- Node 24.15.0, npm 11.12.1, git 2.56.0.
- The Supabase project responds with the shared URL. No table exists in `public` yet.

## Verified deploy

- Vercel project `persona` is linked to the GitHub repo and builds on push.
- The production URL returns 200, and the page hydrates in the browser (animations run, theme class is set).
- Vercel Authentication was turned off so the site is public. The framework preset was set to Next.js, which fixed a 404 on the first builds.

## Not verified

- No Supabase migration has been applied.
- No platform call has been made.
- The landing page has not been checked on a real phone.

## Honest gaps

1. The design came from a template. Only the landing page is adapted; the design system doc records the tokens, but no shared component library exists yet.
2. `README` says docs are the source of truth. Keep them current or delete them.
3. The Vercel token sits in `.env.local`. Rotate it after the project is linked.
