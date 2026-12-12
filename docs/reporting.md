# Reporting and reviews

The agent works every day. The person should not have to watch it. Reports are how the work becomes visible, and how the person keeps direction.

## Three rhythms

| Report | When | Where | Length |
| --- | --- | --- | --- |
| Daily line | Each run day, 18:00 brand time | Activity page and a notification | 3 to 6 lines |
| Weekly review | Monday, 07:00 brand time | Report page plus one mail | One screen |
| Monthly check | First Monday of the month | Report page | One screen, with a strategy decision |

A quiet day still gets a line: "No public action today. Two drafts ready for review."

## Weekly review: what it contains

1. **Goal progress.** Each active goal with the number this week and the number needed.
2. **Reach.** Impressions or views where the platform gives them, replies, profile visits.
3. **Relationships.** New saved people, replies from them, follow-ups done and due.
4. **Content.** Published, handed off, drafts waiting, rejected with the reason.
5. **What worked.** The two best results, each with the evidence.
6. **What did not.** The two weakest, each with the likely cause.
7. **Lessons.** One or two `lesson` memory rows written from the data.
8. **Opportunities.** New ones with a reason and a suggested action.
9. **Decisions needed.** Approvals waiting, permissions missing, a failed connection.
10. **Next week.** A proposed plan with 3 to 7 tasks and the reason for each.

The person can approve the plan, edit it, or write a new direction in chat. The next run uses the result.

## Monthly check: what it adds

- Is the positioning still right? Evidence for and against.
- Which audience segment responded, and which did not.
- Which pillar should grow, pause or end.
- One recommended change to the strategy, or a clear "keep going".
- A revised goal, if the current one is unrealistic.

A strategy change is a proposal. The person accepts it, and the plan changes next week.

## Data it reads

| Source | Use |
| --- | --- |
| `agent_activity` | What ran, what stopped |
| `audit_logs` | Decisions, permissions, handoffs |
| `content_items` | Drafts, published text, handoff state |
| Platform metrics | Views, likes, replies, followers where the API gives them |
| `relationships` | Touches, replies, next steps |
| `opportunities` | Found, accepted, dismissed |
| `memory_items` | Lessons written last week |

A number with no source is not shown. "No data from this platform yet" is a valid line.

## Delivery

- In-app report page first. It is the source of truth.
- One mail through Resend with the same content, short form, and a link to the page.
- A notification row for "report ready", "approval waiting" and "action failed".
- The person can turn off the mail per brand. The page stays.

## Tone

Short sentences. Numbers with a comparison ("12 replies, up from 4"). No praise without evidence. No advice without a reason. A failure is named as a failure.

## What the report must never do

- Invent a metric.
- Count a handoff as a published post.
- Hide a failed action.
- Recommend more volume as the fix without evidence.
- Change the strategy without the person's agreement.
