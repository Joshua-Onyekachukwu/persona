# Journeys and onboarding

The four journeys that decide whether the product works. Each step names what the person sees and what the agent does.

## 1. First week (onboarding)

| Step | Person | Agent | Screen |
| --- | --- | --- | --- |
| 1 | Signs up | — | Auth |
| 2 | Names the brand | Creates the brand, mode `supervised` | Dashboard |
| 3 | Answers 6 questions: role, work, proof, audience, goal, boundaries | Turns answers into claims and memory rows, each with a source | Profile |
| 3a | Or uses the Profile assistant: a few details on one screen | Writes summary and voice notes, saves the answers as a source, proposes claims and saves boundary rows | Profile assistant |
| 4 | Connects one account | Stores an encrypted token, reads the handle | Accounts |
| 5 | Accepts or edits the strategy | Proposes positioning, 3 pillars, 2 audiences, 1 goal | Strategy |
| 6 | Turns on the first week | Builds 3 to 7 tasks with a reason each | Plan |
| 7 | Reviews two drafts | Writes drafts from memory, runs the checks | Content |
| 8 | Reads the first daily line | Runs one task, records the result | Home |

The first run happens inside the page. The background runner takes over once P10 exists.

**Onboarding rules:**

- Six questions, one screen each, a visible skip.
- Every answer becomes a claim or a memory row. Nothing is inferred silently.
- The first plan arrives in under two minutes.
- No permission is granted without a sentence that says what it allows.

## 2. A normal week

The person checks in once or twice.

- Monday: the weekly review, with the proposed next week.
- During the week: a notification only for a decision, a failure, or a reply from a real person.
- The agent researches, writes, publishes inside permission, records touches and follows up.
- The activity page shows the trail at any time.

## 3. Weekly review

```
Report page → read what happened → accept or edit the proposed week → next run starts
```

- The report shows goal progress, reach, relationships, content, what worked, what did not, and decisions needed.
- "Accept the week" turns the proposal into the plan. "Change it" opens the plan editor. "Write to the agent" opens chat.
- A rejection at any point becomes a `lesson` row and shapes the next plan.

## 4. Redirect

```
Chat: "Focus on AI engineering this month."
  → agent answers with what it understood
  → a diff: pillars, topics, paused tasks, new people to watch
  → the person confirms
  → memory and strategy write, plan rebuilds, activity records the change
```

The person never repeats onboarding. A second instruction can undo the first.

## 5. Add a second brand (later)

- The brand switch sits in the dashboard header.
- Each brand keeps its own accounts, memory, plan, permissions and reports.
- The chat thread is per brand. A message to one brand never changes the other.
- The switch is visible, so a person always knows which identity is active.

## Error journeys

| Event | The person sees | The agent does |
| --- | --- | --- |
| Token expired | One prompt with a reconnect button | Pauses that account, keeps the queue |
| Platform rate limit | A line in activity | Stops the run in the window |
| Model failure | A line in activity, rule plan used | Falls back, no fake draft |
| Draft fails a check | The exact problem on the draft | Does not send it for approval |
| Run over budget | A stop line with the reason | Stops, keeps the remaining work |
| Pause pressed | The switch state and queued count | Stops before the next public action |
