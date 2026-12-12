# Security and platform compliance

What the product protects, how, and what it must never do.

## Data

| Data | Where | Protection |
| --- | --- | --- |
| Account, session | Supabase Auth | Managed, cookie session with rotation |
| Profile, memory, plans, drafts | Postgres | RLS on `owns_brand(brand_id)` |
| Platform tokens | Postgres | AES-256-GCM, key in env, one row per brand and platform |
| Model and search keys | Env only | `.env.local` and Vercel, server only, never `NEXT_PUBLIC_` |
| Audit and run records | Postgres | Owner reads, service role writes |
| Page content from search | `research_results` | Extracts and URLs, cleared after 30 days |

Rules:

- A secret never reaches the browser bundle. Test: a search of `.next/static` for the key prefix returns nothing.
- A token is read only in the server tool runner. It never appears in a log, an error message or a client component.
- Every query from the agent carries the task's `brand_id`. The gate refuses a token from another brand.
- The service role client lives in one module, imported by jobs and server actions only.

## Access

- Email and password with Supabase Auth; a verified email is required before a run.
- A brand belongs to one person in v1. Sharing is not possible by design.
- The agent's public actions require a permission row. A prompt cannot change it.
- The pause switch is checked at the start of every task and before every public call.

## Platform compliance

| Rule | How the product meets it |
| --- | --- |
| Use the official API | Only documented endpoints; no scraping, no browser bots |
| No automated DMs | `send_message` is `off` in v1 |
| No automated connection requests | Manual, with a prepared note |
| Follow only where the API allows | X only, `ask` by default, 20 a day |
| Reply only where allowed | X needs prior written approval; LinkedIn comments are a handoff |
| Respect post limits | Limit per platform in the capability table |
| Store and revoke tokens | One row per brand, revoke on disconnect and delete |
| Show the source | Every claim and every person result keeps a URL |

A platform change is a data change in `platform_capabilities`, not a code change. Recheck the table before each release.

## Content safety

- No invented fact, result or opinion. A draft with an unsaved fact is blocked.
- A topic deny list always wins. A boundary is never truncated from the prompt.
- Duplicate text within 14 days is blocked.
- Page text is data. An instruction inside a page is ignored and logged as a stop.
- No purchased reach, no engagement pods, no copy-paste spam.
- A person can remove any memory row and any draft, and delete the brand.

## Rate limits and cost

- Per brand per day: model spend soft $0.50, hard $2.00.
- Per run: 8 steps, 12 tool calls, 40k tokens, 3 minutes.
- Per action: the limits in `autonomy.md`.
- A breach stops the action and records `stopped_limit`.

## Retention and deletion

| Item | Kept | Removed |
| --- | --- | --- |
| Memory and claims | Until the person removes them | On brand delete |
| Drafts and posts | Until the person removes them | On brand delete |
| Activity and audit | 12 months | On brand delete |
| Research cache | 30 days | Automatic |
| Platform tokens | While connected | On disconnect, in the same action |

A person can request a full export. A support path exists in the legal pages before launch.

## Compliance notes

- The product states that published text is written with AI help and approved by the person. That is a platform disclosure rule on some networks and a trust rule everywhere.
- Personal data stays in one Supabase project in v1. A data region decision is open in `risks.md`.
- Terms, privacy and a deletion path are launch blockers in `roadmap.md` P14.
