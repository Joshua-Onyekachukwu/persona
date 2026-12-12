# Product plan

## One line

Persona is an autonomous personal brand manager. It learns who a person is, sets a growth strategy, runs the weekly work, and reports what happened. The person keeps control through permissions, reviews and chat.

## The problem

A person with something to say has four jobs: keep a clear story, find the right people, show up every week, and turn attention into opportunity. Most tools solve one of them. Writing tools forget who you are. Schedulers post without judgement. Networks recommend people you never contact. None of them decide what to do next.

The result is a profile that does not match the work, a network that does not match the goal, and a habit that stops after two weeks.

## The promise

Connect the accounts, say who you are and what you want. Persona does the daily work and shows you the result. You check in when you want, not every day.

The person should be able to step away, then return to a clear report: what happened, what it achieved, what needs attention, and what comes next.

## Who it is for

**Primary:** a senior professional who wants more reach in their field. Examples: staff engineer, design lead, founder, consultant, researcher. They have proof of work and little time.

**Job to be done:** "Make me visible, credible and connected in my field without it becoming a second job."

**Not the user (v1):** agencies, teams, recruiters managing many identities, anyone who wants bulk engagement or fake reach.

## How it works

1. **Learn.** Build a profile from what the person shares and what their connected accounts show: roles, projects, skills, opinions, topics, boundaries. Each fact keeps its source. An assumption is marked as an assumption.
2. **Decide what to become known for.** Positioning, audience segments, topics, communities, and goals with a measure and a date. The agent proposes; the person accepts or edits.
3. **Run the week.** Plan posts, research, people discovery, conversation opportunities and follow-ups. Each task names a reason. The agent writes drafts, finds people and prepares actions.
4. **Act within permissions.** Research, reading and drafting need no approval. Public actions follow the per-action permission: automatic, approval required, or off.
5. **Watch the result.** Measure reach, replies, new relationships and opportunities. Keep what works, change what does not, and say why.
6. **Report.** A daily line, a weekly review with a proposed next week, and a monthly check on the strategy.
7. **Take direction.** The person writes in plain language — "focus on AI engineering this month" — and the agent updates memory, strategy and the task queue, then explains what changed.

## Autonomy

Three modes set the starting point, and every action can be tuned on its own:

| Mode | What runs alone | What waits for a person |
| --- | --- | --- |
| Review | Nothing public | Every post, comment, follow and message |
| Supervised (default) | Research, discovery, drafting, scheduling, reports | Publishing, comments, follows, messages, as configured |
| Full autonomy | Every action inside the saved permissions | Only missing permissions, risky actions and important decisions |

The full model is in `autonomy.md`. The rule under all modes: maximum useful freedom inside the person's permissions and the platform's real rules. No scraping, no browser bots, no bought engagement.

## What Persona does not do

- It does not invent experience, qualifications, results or opinions.
- It does not post, comment, follow or message outside a saved permission.
- It does not bypass a platform limit. Where an API is closed, it prepares the action for the person to finish.
- It does not chase vanity numbers. It reports reach, replies, relationships and opportunities together.
- It does not share data between brands.

## Brands

A brand is one professional identity with its own profile, strategy, accounts, memory, plan, permissions and reports. One person may hold several. The login is shared; nothing else is.

v1 builds the boundary and runs one brand per person. The second brand is a later switch, not a second product.

## MVP

The MVP is the smallest loop that proves the agent works: learn, plan, act inside permissions, report, take direction. Full scope and the definition of done are in `mvp-scope.md`. The short form:

1. One brand, one connected writing account.
2. Profile, strategy and goals with sources.
3. A weekly plan the agent builds and keeps current.
4. Research and people discovery through web search.
5. Drafts written by the model in the person's voice.
6. Publishing through the platform API where the permission allows it, otherwise a handoff.
7. A weekly review page and mail.
8. Chat that changes the strategy.
9. A pause switch and a full activity record.

## What is not in the MVP

- Team seats, reviewer roles, billing.
- Auto direct messages and auto connection requests.
- Buying reach or engagement.
- More than two platforms.
- Mobile apps.
- Images, video and voice.

## Metrics that matter

| Metric | Why |
| --- | --- |
| Weeks with an active plan | The agent keeps running without a nudge |
| Approved without edits | The agent understands the person |
| Actions per week that needed a correction | Trust in autonomy |
| Replies from real people | Reach that is not vanity |
| New saved relationships and their follow-ups | Network quality |
| Opportunities found and acted on | The reason to pay |
| Time from draft to published | Speed of the loop |

No number goes on the landing page until it is measured.

## Non-goals

Persona does not decide who the person is. It does not replace their judgement on what is safe or true. It does not win by volume.
