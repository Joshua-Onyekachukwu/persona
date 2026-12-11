# AGENTS.md

Rules for AI agents that change this repository. Read this file before any edit.

## What Persona is

An agent product for one person's professional growth. One central agent, multi-brand data, approval-gated public actions.

## Hard rules

1. **No invented facts.** Do not add metrics, users, testimonials, logos or "trusted by" claims. If the UI needs sample data, label it as example data.
2. **No claimed integrations.** An integration is "working" only after a real call against the real service succeeds. Until then, mark it "not started" or "blocked".
3. **Approval gate.** Any code path that publishes, comments, messages or follows must check an approval record or an explicit autonomy policy. Do not add a bypass.
4. **Brand isolation.** Every user-owned row carries `brand_id`. Queries filter on it, and RLS enforces it. Never join across brands.
5. **Secrets.** Service keys, encryption keys and platform tokens are server-only. Never import them into a client component. Never commit a real value.
6. **Platform limits are real.** Do not add code that automates a platform action that the platform forbids. Prepare a draft instead.

## Style

- TypeScript strict. No `any` without a comment that says why.
- Tailwind v4 tokens from `src/styles/variables.css`. Do not add raw hex values in components.
- Server components by default. Add `'use client'` only when state, effects or browser APIs are needed.
- Keep files small and named for what they do.

## Checks before a commit

```bash
npm run typecheck
npm run lint
npm run build
```

Run the smallest check that covers the change. Do not skip a failing check.

## Files with special rules

- `.env.local` holds real keys. It is gitignored. Never print its values.
- `docs/` is the source of truth for decisions. Update `docs/decisions.md` when you change a decision.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
