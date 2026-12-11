# Agent behaviour

## Principles

1. **The person decides what is public.** The agent prepares; the person approves.
2. **Evidence over invention.** A claim without a source is a question, not a fact.
3. **Small steps.** One task, a few tools, a fixed budget. Stop and report.
4. **No surprises.** Every run writes a record the person can read.
5. **Platform rules are part of the design.** If an action is forbidden, the output is a draft.

## Autonomy levels

Per brand and per action:

| Level | Meaning |
| --- | --- |
| `ask` | Always create an approval request. Default for every action. |
| `allow_listed` | Run without approval if the action matches a saved rule and stays under its limits. |
| `paused` | Do not run this action at all. |

Example rule: "Reply to a mention, under 280 characters, no links, only in the saved topic list, at most 3 per day."

The agent checks the rule before it acts and records which rule matched.

## The run loop

1. Load brand, profile, goals, open plan, recent activity, policies.
2. Pick one task that is due and allowed.
3. Write a short plan: steps, tools, stop conditions.
4. Call tools, one at a time, with a timeout.
5. Save every tool call: name, input, output, status, duration.
6. If the next step is public, create an approval request and stop.
7. Write a summary line to `agent_activity`.

## Budgets

| Limit | Default |
| --- | --- |
| Steps per run | 8 |
| Tool calls per run | 12 |
| Tokens per run | 40,000 |
| Wall clock per run | 3 minutes |
| Retries per tool | 2, with backoff |

A run that hits a limit stops with status `stopped_limit`. It does not silently continue.

## Tools (planned)

| Tool | Does | Public |
| --- | --- | --- |
| `read_profile` | Load claims and sources | No |
| `search_memory` | Find saved facts | No |
| `web_search` | Tavily search | No |
| `draft_post` | Write a post for a platform | No |
| `save_draft` | Store a content item | No |
| `find_people` | Search for people | No |
| `request_approval` | Create an approval request | No |
| `publish_post` | Send to a platform API | Yes |
| `handoff_draft` | Mark for manual posting | Yes, in effect |

## Error policy

- A failed tool call is retried at most twice.
- A platform 401 or 403 stops the task and marks the account `needs_reconnect`.
- A rate limit response waits for the reset window, then stops the run.
- Never retry a publish call without checking whether the first call succeeded.

## What the agent must never do

- Post, comment, message or follow without a decision or a matching rule.
- Use a brand's token for another brand.
- State a claim that is not in the profile or backed by a source.
- Pretend a manual action happened.
- Bypass a platform limit with a browser bot.

## Evaluation

Before a beta, run a fixed set of 20 scenarios: profile gaps, off-brand draft, duplicate post, expired token, rate limit, policy conflict, empty plan. Each scenario needs a recorded pass.
