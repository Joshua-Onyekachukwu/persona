# Task list for a fully working system

What the product is meant to be, and every task between here and that. `Done` means it works and was tested. `Next` means the work is clear and nothing blocks it. `Blocked` means a key, an app or a decision is missing.

## 1. Identity and memory

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 1.1 | Email signup, login, logout, session | Done | A person signs in and sees only their own data |
| 1.2 | Brand create and switch, one identity per brand | Done | Two brands never share a row |
| 1.3 | Profile summary and voice notes | Done | The summary saves and reloads |
| 1.4 | Sources with links | Done | A source keeps its URL and title |
| 1.5 | Claims with a source, accept and reject | Done | An accepted claim needs a source |
| 1.6 | Memory items with full-text search | Next | A search for a phrase returns the saved fact |
| 1.7 | Agent context builder | Next | One call returns profile, claims, memory, goal and policy |
| 1.8 | Password reset mail | Blocked (Resend) | A reset link arrives and works |

## 2. Strategy and planning

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 2.1 | Positioning, pillars, cadence | Done | Saved per brand |
| 2.2 | Goals with a measure and a date | Done | An active goal drives the plan |
| 2.3 | Audience segments with keywords | Done | The plan names the audience |
| 2.4 | Weekly plan from saved rows | Done | Tasks with a reason, platform and date |
| 2.5 | Approve or skip a task | Done | Status changes and stays |
| 2.6 | Model-written briefs | Blocked (OpenRouter) | Briefs improve and still cite only saved facts |
| 2.7 | Plan a second week and compare | Next | Last week's decisions shape the new plan |
| 2.8 | Weekly report | Blocked (Resend) | One mail per week with the result |

## 3. Content and approval

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 3.1 | Draft from a task, with versions | Done | Each save raises the version |
| 3.2 | Send for approval | Done | A pending request exists |
| 3.3 | Approve or reject with a record | Done | Decision row, status and audit line |
| 3.4 | Copy and mark as handed off | Done | Text copies, status `handoff`, audit line |
| 3.5 | Model-written draft | Blocked (OpenRouter) | A draft arrives in the person's voice |
| 3.6 | Length and rule checks before approval | Next | An over-limit draft cannot be approved |
| 3.7 | Publish to X through the API | Blocked (X app) | A real post appears on a test account |
| 3.8 | Publish to LinkedIn through the API | Blocked (LinkedIn app) | A real post appears on a test account |

## 4. People and reach

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 4.1 | Research with web search | Blocked (Tavily) | A search returns three useful people |
| 4.2 | Save a person and the next step | Next | A saved person has a stage and a next step |
| 4.3 | Outreach drafts | Next | A message draft waits for approval |
| 4.4 | Follow-up list | Next | People with no touch in 14 days appear |

## 5. Accounts and platform rules

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 5.1 | X developer app and OAuth | Blocked (owner) | A test account connects |
| 5.2 | LinkedIn app with Share on LinkedIn | Blocked (owner) | A test account connects |
| 5.3 | Token encryption at rest | Next | No plain token in any table |
| 5.4 | Refresh and reconnect flow | Next | A dead token shows a clear prompt |
| 5.5 | Platform capability table used by the plan | Done | The plan respects open and closed actions |
| 5.6 | Autonomy rules beyond pause | Next | A saved narrow rule runs and is recorded |

## 6. Runs, reporting and safety

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 6.1 | Activity page with every recorded event | Done | Plan runs, requests, decisions, handoffs and audit rows, newest first |
| 6.2 | Background job runner | Blocked (Trigger.dev) | A weekly run happens with no one on the page |
| 6.3 | Retry and failure record | Next | A failed task shows `failed` and a reason |
| 6.4 | Run budgets | Next | A run stops at the step and token limit |
| 6.5 | Rate limits per user and brand | Next | A burst is rejected, not queued forever |

## 7. Product polish

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 7.1 | Onboarding checklist on the dashboard | Next | A new brand sees the next step |
| 7.2 | Empty and error states on every page | Next | No page shows a blank panel |
| 7.3 | Mobile pass | Next | Every page works at 390px |
| 7.4 | Keyboard and contrast pass | Next | A full flow works without a mouse |
| 7.5 | Settings: timezone, delete account | Next | A person can remove their data |
| 7.6 | Custom domain and auth redirects | Next | The site runs on its own domain |

## 8. Operations and launch

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 8.1 | Sentry errors | Blocked (Sentry) | A test error arrives with a stack |
| 8.2 | PostHog funnel | Blocked (PostHog) | Signup, plan and approval events show |
| 8.3 | Backups and restore test | Next | A restore to a scratch project works |
| 8.4 | Legal pages and data deletion | Next | Terms, privacy and a delete path exist |
| 8.5 | Uptime check | Next | An alert fires when the site is down |
| 8.6 | Pricing and billing | After v1 | A person can pay, and limits apply |

## The MVP definition of done

1. Sign up, create a brand, finish a profile. **Done.**
2. Get a weekly plan. **Done from saved rows.** Model-written briefs wait for a key.
3. Approve one draft and reject one. **Done.**
4. Publish through a real API, or hand off with a copy action. **Handoff is done.** API publish waits for the two apps.
5. Activity shows both actions with times and results. **Done.**
6. No public action without a decision record. **Done.**

Steps 1, 2, 3, 5 and 6 work today. Step 4 works as a handoff. The MVP is usable now for planning, writing, approval and handoff.
