# Contributing

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Before you open a pull request

```bash
npm run typecheck
npm run lint
npm run build
```

The build must pass. A pull request that changes UI needs one screenshot in the description.

## Commit style

`type(scope): why it changed`

Examples:

```
feat(plan): create a weekly plan from the saved goal
fix(auth): refresh the session cookie on every route
docs(risks): record the X search cost
```

Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`.

## Code rules

- TypeScript strict. No `any` without a reason in a comment.
- Server component first. `'use client'` only when needed.
- Design tokens from `src/styles/variables.css`. No raw hex in components.
- One module owns one set of tables.
- A public action needs an approval check.

## What not to add

- Fake data of any kind, including "sample" metrics shown as real.
- A dependency that duplicates one already in the project.
- A platform automation the platform forbids.
- A new page before the current phase is done.
