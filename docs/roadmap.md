# Roadmap

Phases from the current build to an autonomous brand manager. Each phase ends with something a person can try, and one check that proves it.

| Phase | Name | Output | State |
| --- | --- | --- | --- |
| P0 | Foundation | Repo, app, landing, docs, deploy | Done |
| P1 | Design system | Tokens, buttons, forms, cards, motion | Done |
| P2 | Auth and brands | Email login, session, brand, RLS | Done |
| P3 | Profile intake | Sources, claims, profile editor | Done |
| P4 | Strategy | Goals, audiences, positioning, cadence | Done |
| P5 | Planning and content | Weekly plan, draft, approval, handoff | Done |
| P6 | Activity | Every run, decision and handoff in one list | Done |
| P7 | Learning | Memory search, context builder, model drafts | Done |
| P8 | Research | Tavily search, topic watch, people discovery | Done |
| P9 | Accounts | X and LinkedIn OAuth, encrypted tokens, reconnect | Vault and reconnect done; OAuth blocked on apps |
| P10 | Durable runs | Trigger.dev queue, retries, budgets, pause | Queue, budgets and jobs done; live proof blocked on key |
| P11 | Autonomy engine | Permission model, automatic actions inside limits | Gate and settings done; real publish path needs P9 |
| P12 | Chat control | One thread per brand, instruction becomes change | Done |
| P13 | Reviews | Daily line, weekly review, mail, plan proposal | Pages done; mail blocked on Resend |
| P14 | Launch hardening | Sentry, PostHog, settings, legal, backups, domain | Settings, legal, health and backup script done; Sentry, PostHog and domain open |

The order changed with the new vision. Learning and research come before publishing, because a manager that cannot remember or research is not useful even with an API key.

## Why this order

- **P7 before P8.** Model drafts need the context builder. Without memory, drafts repeat and drift.
- **P8 before P11.** Discovery feeds the plan. Autonomy without discovery only posts.
- **P9 before P11.** Autonomy needs a real publish path. A permission that ends in a copy button is a handoff, not autonomy.
- **P10 before P13.** A report needs runs that happen while the person is away.
- **P12 can run beside P7 and P8.** Chat is the control surface; it needs memory, not publishing.

## Phase checks

| Phase | Passes when |
| --- | --- |
| P7 | A search for a saved phrase finds the row, and a draft uses a memory row and cites it |
| P8 | A search returns three people with a source and a reason the person can open |
| P9 | A test account connects, a post publishes, and a dead token shows the reconnect prompt |
| P10 | A scheduled run finishes with no browser open and a failed run retries once, then stops |
| P11 | One post goes out under `auto` with a limit breach stopped and recorded |
| P12 | "Focus on AI engineering this month" changes the next plan and shows the change |
| P13 | One mail arrives with the weekly review and the next plan |
| P14 | A test error reaches Sentry, a funnel event reaches PostHog, and a restore works |

## Not planned

Bulk engagement, bought reach, scraping private data, auto direct messages, auto connection requests, or any action a platform forbids. A closed API becomes a prepared action, never a browser bot.

## After v1

- Billing and usage limits.
- A second brand switch in the UI.
- More platforms (Bluesky, Mastodon, a personal site).
- Memory quality: embeddings, reranking.
- A reviewer role for one person to check another.
- A public profile page built from the accepted claims.
