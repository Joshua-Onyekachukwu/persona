# Memory architecture

Persona must remember the person across weeks and across runs. Memory is data, not chat history.

## What is remembered

| Kind | Example | Source | Lifetime |
| --- | --- | --- | --- |
| Fact | "Lead engineer on the billing platform at Acme, 2021 to 2024" | Person, or a source link | Until edited or removed |
| Claim | "Built the migration that cut invoice errors by 40%" | Drafted from a source, accepted by the person | Versioned |
| Preference | "No emoji. Short sentences. No politics." | Person, or learned from edits | Until changed |
| Boundary | "Do not post about my current employer" | Person | Until changed |
| Opinion | "I think most AI tooling over-promises on autonomy" | Person | Until changed |
| Goal | "Reach 2,000 relevant followers by March" | Person | Until met or replaced |
| Lesson | "Threads about migrations get replies; quote posts do not" | Measured result | Kept, revisited monthly |
| Interaction | "Replied to Dana's post on 3 Dec; she answered" | Tool call | Kept for relationship history |

## Tables

`memory_items` holds one row per memory.

| Column | Notes |
| --- | --- |
| `id`, `brand_id` | Brand is the isolation boundary |
| `kind` | `fact`, `preference`, `boundary`, `opinion`, `lesson`, `interaction` |
| `content` | One sentence, plain text |
| `source_id` | Null only for a preference or boundary the person typed |
| `confidence` | `stated`, `inferred`, `measured` |
| `topics text[]` | For filtering by pillar |
| `status` | `active`, `superseded`, `removed` |
| `search tsvector` | Generated from content |
| `embedding vector(1536)` | Added later, not in v1 |
| `created_at`, `updated_at` | |

`profile_claims` keeps the professional facts that need a source. `memory_items` keeps the softer context: preferences, boundaries, lessons.

## Rules

1. A fact with no source and no person statement is not a fact. It is a question in the profile view.
2. The agent may write `lesson` and `interaction` rows alone. It may write `fact`, `preference`, `boundary` and `opinion` only from something the person said or a source.
3. A change never deletes history. An edit writes a new row, sets the old row to `superseded` and points to the new row. The History list on the memory page shows the old rows.
4. Chat instructions become memory rows. "Focus on AI engineering this month" writes a preference and a strategy note, then changes the plan.
5. Memory is per brand. A row without `brand_id` is a bug.

## Retrieval

The context builder is one server function, `buildBrandContext(brandId, purpose)`, in `src/lib/agent/context.ts`. Search and writes are in `src/lib/agent/memory.ts`. The page is `/dashboard/brands/[id]/memory`.

| Purpose | What it loads |
| --- | --- |
| Plan | Goal, strategy, pillars, cadence, 20 recent memories, 40 accepted claims, last week's results, permissions |
| Draft | Task brief, voice notes, 10 recent memories on the topic, 10 accepted claims, boundaries, platform rule |
| Reply | Target post text, topic list, boundaries, 5 recent interactions with that person |
| Report | Week's actions, results, lessons, goals |
| Chat | Last 20 messages, current strategy, permissions, 30 memories ranked by topic |

Order inside the prompt: boundaries first, then facts, then preferences, then recent results. A boundary is never truncated.

## Search

v1 uses Postgres full-text with `websearch_to_tsquery` and a trigram fallback on names. The person can search memory in the UI and see why a row exists.

pgvector comes later, when full-text misses synonyms. The interface stays the same: one `searchMemory` function.

## Forget and delete

- The person can remove one memory row or all rows for a topic.
- A removed row drops from retrieval at once; the audit row keeps the fact that a removal happened, not the text.
- Deleting a brand deletes its memory rows, plans, drafts, people and reports.

## Quality checks

Each week, one script checks:

1. Every accepted claim has a source or a person statement.
2. No active memory row is duplicated by content.
3. No boundary is missing from the context used by the last three drafts.
4. Retrieval returns the boundary and the goal for every plan and draft prompt.

A failure is a bug, not a note.
