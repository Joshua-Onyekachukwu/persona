# Decision log

Newest first. One entry per decision that changes the build. Add the date, the choice and the reason.

## 2026-12-12 — The plan is built from saved rows first

`buildPlanFromStrategy` turns the stored goal, pillars, cadence, audiences and accepted claims into the week. When `OPENROUTER_API_KEY` is set, `buildPlanWithModel` writes sharper briefs from the same facts and falls back to the rule plan on any error.

Reason: a plan that needs a paid key cannot be tested or used today. A rule plan is honest, it names a reason for every task, and it upgrades without a rewrite.

## 2026-12-12 — Audit rows are written with the service role

The owner policy on `audit_logs` is read-only. Server actions write the log with the service-role client, and a failed log does not break the user action.

Reason: an audit row must not be editable or forgeable from the browser. The first test showed the insert was blocked, which is why the earlier actions had no log line.

## 2026-12-12 — Approval owns the publish decision

A draft cannot move to `approved` without an `approval_requests` row in `pending` and an `approval_decisions` row from the user. Approval closes the plan task and writes the audit line. Handoff is a separate, recorded step.

Reason: this is the product promise. The gate is data, not a UI hint.

## 2026-12-12 — Two platforms: X and LinkedIn

GitHub is out of the product. Persona supports X and LinkedIn only, and the landing page, the numbers section and the FAQ say so.

Reason: GitHub has no place in the publishing loop. Listing it made the product look wider than it is.

## 2026-12-12 — Copy speaks as a live product

The landing page no longer says "in development", "follow the build" or "private beta next". The hero offers "Start your first week", the navigation offers "Get started" and the FAQ answers "Is it live?" with yes.

Reason: the product is usable end to end for signup, brand, profile and strategy. The old copy described a waitlist the product does not have.

## 2026-12-12 — Scroll reveal without GSAP

`RevealAnimation` marks its child, and one `RevealRuntime` client component reveals marked elements with a shared IntersectionObserver. CSS does the fade and rise.

Reason: GSAP set inline styles before hydration and React 19 reported a mismatch. The new version keeps server and client markup identical, works with no JavaScript, and gives every section the same motion.

## 2026-12-12 — Theme toggle on the dashboard

`ThemeToggle` has a `floating` variant for the marketing footer and an `inline` variant for the dashboard header. Both read the same local `ThemeProvider`.

Reason: the dashboard was light only, and a person who picked dark mode lost it after sign in.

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
