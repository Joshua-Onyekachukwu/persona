# Decision log

Newest first. One entry per decision that changes the build. Add the date, the choice and the reason.

## 2026-12-25 — Onboarding link reading has one time budget

All link reads in one onboarding run share a 15-second deadline: 8 seconds per request, a bounded DNS lookup, and bounded redirects and GitHub calls. The model call stops at 25 seconds and the onboarding page sets `maxDuration = 60`, so the action returns inside the Vercel function limit with the links it read. A link that runs out of time is reported as not read; it does not fail the fill. A page flagged for injection is logged, then its text and facts are dropped before the model, the claims path and the source save.

Reason: the server action timed out on Vercel when a link was slow, and a flagged page could still reach the GitHub facts fallback.

## 2026-12-25 — Onboarding reads public links, not login-walled sites

The profile assistant fetches up to 5 public links: normal HTML pages and GitHub profiles through the public GitHub API. LinkedIn, X, Instagram, Facebook and TikTok links are saved as sources but not fetched. Private and local network addresses are refused and every redirect is checked again. Page text is scanned for prompt injection before it reaches the model.

Reason: a portfolio and a GitHub profile show real work with little effort. LinkedIn and X do not allow automated page reads, so Persona does not scrape them.

## 2026-12-25 — Sentry, PostHog and Resend are on hold

The owner asked to defer error tracking, product analytics and email for now. Their env vars stay empty and the features stay off. The product does not claim they are active.

Reason: focus on OAuth publishing and the dev worker first.

## 2026-12-25 — Trigger.dev moves to project proj_frdruycwigupvgpvswaf

`trigger.config.ts` points at the new project and `@trigger.dev/sdk` and `@trigger.dev/build` are pinned to `4.9.10` to match the CLI. The Development API key is in `.env.local` only.

Reason: the owner created a new Trigger.dev project for Persona.

## 2026-12-16 — Hero art and section scroll flow

The hero preview card is replaced by one generated abstract image (`public/images/persona/hero-art.jpg`) in a gradient frame. Every landing section uses one shared `LandingMotion` runtime with GSAP ScrollTrigger for its scroll flow: fade, blur, rise, side slide, bar growth, progress lines and a soft hero parallax. The feature examples are labelled Example profile, Example plan and Example draft.

Reason: the owner asked for an image in the hero and the same smooth motion the FAQ section already had on every section. The image has no text and no fake task statuses.

## 2026-12-12 — Trigger.dev runs the background work

Project `proj_afxqwjiiaamzzmsdevbx`, config at `trigger.config.ts`, tasks in `src/trigger/`. Packages pinned to `4.9.7` so the CLI and the SDK match. The dev secret key lives in `.env.local` only.

Reason: a durable queue is the base of every autonomous action. Vercel functions cannot hold a long run, and a browser tab is not a scheduler.

## 2026-12-12 — Mobile menu is a flat list

The mobile menu no longer hides links behind a collapsible group. It lists every section, then Sign in and Get started, and closes on a tap or the Escape key.

Reason: a single hidden group added a tap and hid the main action. A short flat list is faster on a phone.

## 2026-12-12 — Persona is an autonomous brand manager

The product moved from plan-and-draft to run the presence, report, and take direction. Research, discovery and drafting run alone. Public actions follow a per-action permission. The person reviews through reports and chat.

Reason: the owner clarified the vision. A manager that asks about every action is a queue with a chat box.

## 2026-12-12 — Supervised is the default mode

A new brand starts in `supervised`: private work automatic, public work `ask`. `autonomous` for a category is earned after 20 drafts approved without an edit, and needs one confirmation.

Reason: trust is earned with evidence. One bad automatic post costs more than a week of approvals.

## 2026-12-12 — The permission gate is code, not a prompt

`src/lib/agent/gate.ts` checks pause, account health, topics, limits, duplicates and the permission value before every public tool call. Every automatic action writes a decision row with `decided_by = 'policy'` and the rule id.

Reason: a model must not be able to grant itself a permission, and a person must be able to trace every post to a rule.

## 2026-12-12 — Chat is the control surface

One thread per brand. An instruction becomes memory, strategy and queue changes, shown as a diff before it applies.

Reason: people state direction in sentences, not forms. The change still has to be data and it still has to be visible.

## 2026-12-12 — Keys live in env, never in the client

`OPENROUTER_API_KEY` and `TAVILY_API_KEY` are in `.env.local` and the Vercel project env, server only. No `NEXT_PUBLIC_` name for a secret. Supabase holds brand data and encrypted platform tokens, not model or search keys.

Reason: a key in the browser is a public key. A key in a table is a copy that drifts from the env.

## 2026-12-12 — Free model until credits arrive

The OpenRouter key is valid but the account has no credits. `OPENROUTER_MODEL_FAST` and `_REASONING` point at a free model so the path runs. Paid models replace them when credits exist.

Reason: a working free model proves the call path. The rule plan still covers a model failure.

## 2026-12-12 — FAQ art is portrait

The FAQ image sits in a 3:4 frame at 340px wide, next to the questions in a 1040px centred row.

Reason: the owner asked for a vertical image. The same artwork and tokens are kept; only the frame and the row changed.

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
