# Persona

Persona is an autonomous agent for professional growth. It learns a person's story, sets a weekly plan, and prepares the work: research, drafts, follow-ups and reports. The person approves everything that goes out.

The product is in development. This repository holds the code, the plan and the decisions.

## Status

| Area | State |
| --- | --- |
| Landing site | Built and live at https://persona-smm.vercel.app. Copy is for review. |
| Product plan and architecture | Written. See [`docs/`](docs/). |
| Supabase project | Created. Schema not applied yet. |
| Agent, auth, background jobs | Not started. |
| Platforms (X, LinkedIn, GitHub) | Not started. Apps not registered. |

No part of the product claims to work until it is tested against the real service.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage) · OpenRouter · Trigger.dev · Vercel · Tavily · Sentry · PostHog · Resend.

The app is a modular monolith. One central agent, one database, clear module borders.

## Run it

```bash
npm install
cp .env.example .env.local   # fill the values you have
npm run dev                  # http://127.0.0.1:3000
```

Checks:

```bash
npm run typecheck
npm run lint
npm run build
```

## Repository layout

```
src/app          Routes (App Router). One route today: /
src/components   UI: home sections, shared chrome, animation, ui primitives
src/config       Site constants
src/styles       Design tokens and utilities
docs             Product, architecture, database, infra, design and process docs
```

## Rules of the project

1. **No fake data in the product.** No made-up metrics, statuses or activity. Sample data in the UI must be labelled.
2. **Approval before publish.** No public action runs without a recorded decision, unless a policy for that account allows it.
3. **One brand, one identity.** Records carry a `brand_id`. Data never crosses brands.
4. **Platform rules first.** Where an API is closed, Persona prepares a draft for the person. No bypassing.
5. **Server secrets stay on the server.** The service role key and encryption keys never reach the browser.

See [`AGENTS.md`](AGENTS.md) for the rules that apply to AI agents that work in this repo.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/product-plan.md](docs/product-plan.md) | Users, jobs, flows, scope |
| [docs/architecture.md](docs/architecture.md) | Modules, boundaries, data flow |
| [docs/database.md](docs/database.md) | Schema, RLS, migrations |
| [docs/infrastructure.md](docs/infrastructure.md) | Services, keys, environments, cost |
| [docs/design-system.md](docs/design-system.md) | Tokens and components from the landing design |
| [docs/roadmap.md](docs/roadmap.md) | Phases P0 to P10 |
| [docs/mvp-scope.md](docs/mvp-scope.md) | What ships first and what waits |
| [docs/access-checklist.md](docs/access-checklist.md) | Accounts, keys, approvals |
| [docs/risks.md](docs/risks.md) | Risks and open decisions |
| [docs/readiness.md](docs/readiness.md) | Build readiness by phase |
| [docs/agent-behaviour.md](docs/agent-behaviour.md) | Autonomy levels and guardrails |
| [docs/runbook.md](docs/runbook.md) | Local dev, migrations, deploy |
| [docs/decisions.md](docs/decisions.md) | Decision log |
