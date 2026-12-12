# Autonomy and permissions

How much Persona may do alone, and how a person changes that. This file is the source of truth for the permission model. The code must match it.

## Principle

Maximum useful freedom inside three limits:

1. The person's explicit permission for that action.
2. The platform's real rules and API.
3. The safety rules in this document.

A missing permission is not a failure. The agent prepares the action and asks.

## Three modes

A mode sets the default for every action. Each action can then be tuned on its own.

| Mode | Default for public actions | Default for private actions |
| --- | --- | --- |
| `review` | Ask every time | Automatic |
| `supervised` | Ask for publish, comment, follow, message | Automatic |
| `autonomous` | Run inside the saved limits | Automatic |

Private actions are research, reading, memory writes, drafting, scoring, planning and reporting.

`supervised` is the default for a new brand. The person can change it in settings, and the change writes an audit row.

## Per-action permissions

Each row is one brand, one action.

| Action | Values | Default | Notes |
| --- | --- | --- | --- |
| `research` | `auto`, `off` | auto | Web search, reading public pages |
| `discover_people` | `auto`, `off` | auto | Finds people, saves a shortlist |
| `draft_content` | `auto`, `off` | auto | Writes a draft; saves only |
| `schedule_content` | `auto`, `ask`, `off` | auto | Places a draft on the calendar |
| `publish_post` | `auto`, `ask`, `off` | ask | Sends to X or LinkedIn |
| `publish_thread` | `auto`, `ask`, `off` | ask | Multi-part post |
| `comment` | `auto`, `ask`, `off` | ask | Thoughtful reply on a chosen post |
| `follow` | `auto`, `ask`, `off` | ask | Only where the platform allows it |
| `send_message` | `ask`, `off` | off | Direct messages stay manual in v1 |
| `accept_invite` | `ask`, `off` | ask | Connection requests |
| `delete_content` | `ask`, `off` | ask | Removing a published post |

`ask` means the agent creates an approval request, then stops. The request shows the exact text, the target, the reason and the rule that would have allowed it.

## Limits on automatic actions

Even in `auto`, a saved limit applies. Each limit is data, checked before the action.

| Limit | Default |
| --- | --- |
| Posts per day | 2 |
| Posts per week | 8 |
| Comments per day | 5 |
| Follows per day | 20 |
| Follows per week | 100 |
| Messages per day | 0 in v1 |
| Same person touched per week | 1 |
| Link in a post | Allowed only if the person set it |
| Topic allow list | Required for comments |
| Topic deny list | Always wins |
| Quiet hours | 22:00 to 07:00 in the brand timezone |

A limit breach stops the action and writes `stopped_limit`. It does not queue a second attempt.

## Stop conditions

The agent stops the whole run and notifies the person when:

- a platform returns 401 or 403, or the token is dead;
- a platform returns a rate limit outside the retry window;
- the same action fails twice;
- the draft repeats something published in the last 14 days;
- the draft states a fact that is not in the profile or backed by a source;
- the action is outside the saved topic list or inside the deny list;
- the run hits a step, token or time budget;
- the person pressed pause.

## Pause

- One switch pauses a brand.
- One switch pauses a connected account.
- Pause is checked at the start of every task and before every public action.
- Pause does not lose queued work. Tasks wait in `paused` and resume when the switch is off.

## How a person changes permissions

1. Settings shows every action with its current value.
2. A change saves at once, writes an audit row, and shows what the new value allows.
3. The agent reads the value on its next task. No restart is needed.
4. A change from `ask` to `auto` asks for one confirmation, because it removes a review step.

## What the agent never does, in any mode

- Invent a fact, a result or an opinion.
- Act from a brand's token under another brand.
- Use a browser bot, scrape a private page, or work around a platform limit.
- Buy followers, likes or comments.
- Send a direct message or connection request without an explicit approval, in v1.
- Publish the same text twice.
- Hide an action from the activity record.

## Audit

Every permission change, approval, automatic action, stop and failure writes a row. The activity page shows them newest first with the time, the rule and the result. A person can trace any public action back to the permission that allowed it.

## Open decisions

| # | Decision | Current lean |
| --- | --- | --- |
| A1 | Can a brand run `autonomous` before 30 days of clean supervised runs? | No; offer it after 20 approved drafts without an edit |
| A2 | Does a follow need its own approval on LinkedIn? | Yes; LinkedIn has no public follow API for people |
| A3 | Do comments get a separate topic list? | Yes; comments need a narrower list than posts |
| A4 | Should the agent act when the person is asleep? | Yes, inside quiet hours; the report waits for morning |
| A5 | Auto-reply to mentions | No in v1; replies need a person to pick the mention |
