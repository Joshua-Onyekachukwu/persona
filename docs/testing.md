# Testing and acceptance

How each phase is proved. A phase is not done because the code compiles. It is done when its check ran and passed.

## Layers

| Layer | Tool | What it covers |
| --- | --- | --- |
| Types | `tsc --noEmit` | Every change |
| Build | `next build` | Every change |
| Unit | Vitest | Policy gate, context builder, checks, report maths |
| Data | SQL script with the service role | Migrations, RLS, constraints |
| Flow | Browser at 1440 and 390 | Sign up, brand, plan, draft, approve, handoff, activity |
| Integration | Live key, test account | X post, LinkedIn post, Tavily search, model call |
| Job | Trigger.dev test run | Schedule, retry, recovery, pause |
| Safety | Scripted scenarios | The 12 cases in `agent-behaviour.md` |

Unit tests are required for the permission gate, the draft check and the report totals. Those three decide what is public and what the person is told.

## Gates

| Gate | Must pass |
| --- | --- |
| Commit | Types and build |
| Phase | The phase check in `roadmap.md`, plus one browser flow |
| Release | All phase checks, the 12 safety scenarios, RLS isolation test, restore test |

## RLS and isolation

1. Two accounts, one brand each.
2. Account A cannot read, update or delete any row of brand B, by id or by list.
3. A tool run with brand A's task cannot read brand B's token.
4. Deleting a brand removes its rows and leaves the other brand intact.

Run this after every migration that touches a policy.

## Flow checklist

| Step | Expected |
| --- | --- |
| Sign up | Session created, dashboard shown |
| Create brand | Brand row, one owner |
| Add source and claim | Claim holds a source, accept works |
| Save strategy | Rows reload after a refresh |
| Build plan | Tasks with a reason, a platform and a date |
| Approve a task | Status `approved`, link to write |
| Save a draft | Version rises |
| Send for approval | Pending request, no public action |
| Approve | Decision row, audit row, task `done` |
| Reject | Status back to draft, reason stored |
| Handoff | Copy works, status `handoff`, audit row |
| Activity | Events in order, with time and result |
| Pause | Next run does nothing, queue kept |

## Safety scenarios

The 12 in `agent-behaviour.md` are run against a test brand before a beta. Each result is written in `readiness.md` with the date.

## Phase checks that ran (2026-12-13)

| Phase | Command | Result |
| --- | --- | --- |
| P7 | `npx tsx scripts/check-p7.ts` | Phrase found by search; fallback draft cited the row and passed every check; an unsourced number failed |
| P8 | `npx tsx scripts/check-p8.ts` | 8 sources; second call cached; 8 people with a source and a reason |
| P12 | `npx tsx scripts/check-p12.ts <brandId> "RAG evaluations"` | Pillar added; next plan used it; diff saved |

The scripts create and remove their own rows. The browser check used a test account that was removed after the run.

## What is not tested yet

- Real publishing, because no platform app exists.
- Background runs, because no production Trigger.dev key exists.
- Model output quality, because the free model hit its daily limit on 2026-12-13. The path was proven on 2026-12-12; quality needs credits.
- The chat parser only reads a clear set of instructions. A free sentence with no keyword returns a short guide, not a change.
- Load, mobile devices, and a long-running memory set.

## Rule

A check that cannot run is written as "not run", never as "passed". A key that is missing turns a feature off; it does not turn on a fake.
