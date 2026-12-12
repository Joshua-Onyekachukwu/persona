# MVP scope

The MVP proves one thing: Persona can run a person's professional presence for a week inside their permissions, and report it clearly. It is not a dashboard collection. It is an agent with a small set of supporting views.

## The MVP loop

```
connect → learn → strategy → run the week → permission gate → publish or hand off
   → measure → weekly review → redirect → run the next week
```

## In

| Area | Included in the MVP |
| --- | --- |
| Accounts | Email auth, one brand per person, one connected writing account (X or LinkedIn) |
| Learning | Manual profile, source links, claim review, memory search |
| Strategy | Positioning, topics, audience, one to three goals with a measure and a date |
| Autonomy | Modes and per-action permissions; `supervised` default; pause per brand and account |
| Planning | A weekly plan the agent owns, with a reason per task and a review notice |
| Research | Web search through Tavily: topics, conversations, people |
| Writing | Model drafts in the person's voice, with a length and rule check before approval |
| Publishing | API publish where the permission and the platform allow it; otherwise a copy handoff |
| People | A shortlist with a source, a reason, a stage and a next step |
| Chat | One persistent thread per brand; a plain-language change becomes a saved change |
| Activity | Every run, action, decision, stop and failure, newest first |
| Reports | A weekly review page, plus a mail at the same time |
| Runs | Durable background runs, retries, budgets, recovery after a restart |
| Safety | Approval gate, source-linked facts, topic deny list, duplicate check, audit log |

## Out

- Payments and plans.
- Teams, reviewer roles, shared brands.
- Auto direct messages and auto connection requests.
- Buying reach, engagement or followers.
- Scraping, browser bots, private data.
- More than X and LinkedIn.
- Mobile apps.
- Images, video and voice.
- CRM or analytics imports.
- Languages other than English at launch.

## Deliberate limits to state in the product

- X: posting works with a developer app; search needs a paid tier; automated replies need written approval from X.
- LinkedIn: member posts work with `w_member_social`; people search, messaging and connection requests are closed to apps.
- Where an API is closed, the agent prepares the action and the person finishes it.
- A brand can earn `autonomous` for a category after 20 clean supervised runs. Until then the value stays at `ask`.

## Definition of done

1. A person signs up, creates a brand and connects one account.
2. The agent builds a strategy and a weekly plan from saved facts, with a reason per task.
3. Research returns real sources for topics and people, and the person can open each one.
4. A model-written draft passes a length and fact check.
5. One draft is published through the API, or handed off with a copy action.
6. A second draft is rejected, and the rejection changes the next plan.
7. The weekly review page and the mail show what happened, with times and results.
8. A chat message changes the topic focus, and the change appears in the next plan.
9. Pause stops the next run without losing queued work.
10. Every public action traces to a permission and a decision.

Steps 1, 2, 5 (handoff), 9 and 10 exist today. Steps 3, 4, 6, 7 and 8 are the build between here and the MVP.

## What "done" is measured against

| Measure | Target for the MVP review |
| --- | --- |
| A week runs with no manual step except decisions | 1 of 1 weeks |
| Plan tasks with a source-backed reason | 100% |
| Drafts approved without an edit | 6 of 10 |
| Public actions with a permission trail | 100% |
| Weekly report delivered | 1 of 1 weeks |
| Chat change reflected in the next plan | 1 of 1 |

## Risks this scope accepts

- The model can write a weak draft; the approval step and the rule check cover it.
- Web search returns noise; the source link and the person's shortlist cover it.
- A platform can remove a permission; the capability table and the handoff cover it.
- Autonomy can surprise a person; the default mode and the pause switch cover it.
