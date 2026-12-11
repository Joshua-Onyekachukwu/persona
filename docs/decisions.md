# Decision log

Newest first. One entry per decision that changes the build. Add the date, the choice and the reason.

## 2026-12-11 — Public production site on Vercel

The Vercel project `persona` builds from GitHub on push and serves https://persona-smm.vercel.app. The framework preset was set to Next.js and Vercel Authentication was turned off.

Reason: the first deploys used the "Other" preset and returned 404. The site must be public for review.

## 2026-12-11 — Single app at the repo root

The landing template moved from `analytics-reporting/` to the repo root and became the app. Unused pages and components were removed.

Reason: one route tree, one build, no duplicate configs. The template's design tokens and primitives stayed.

## 2026-12-11 — Prune the template to a landing page

Removed 45 marketing routes, fake metrics, testimonials, team blocks and stock avatar sections.

Reason: the product has no such facts yet. Shipping them would be false.

## 2026-12-11 — No newsletter form in the CTA

The template's email capture was replaced with links to the repository and the docs.

Reason: there is no list backend. A form that fails silently is worse than a link.

## 2026-12-11 — Brand as the tenancy boundary

All user-owned records carry `brand_id`, and RLS uses `owns_brand(brand_id)`.

Reason: a person may hold several professional identities, and they must never mix.

## 2026-12-11 — npm is the package manager

`bun install` failed to resolve packages on the build machine. npm installed the same tree without errors.

Reason: a lockfile must be reproducible on this machine.

## 2026-12-11 — Manual handoff is a first-class result

Where a platform has no API for an action, the agent produces a copy-ready draft and records `handoff`.

Reason: the product must not need a rule-breaking workaround to be useful.

## 2026-12-11 — Approval before publish in v1

Every public action creates an approval request. Autonomy policies exist but default to `ask`.

Reason: trust is the product. Automation comes after the person sees the agent is right.
