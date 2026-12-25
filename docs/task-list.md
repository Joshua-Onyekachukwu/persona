# Task list for a fully working system

Every task between here and an autonomous brand manager. `Done` means it works and was tested. `Next` means the work is clear. `Blocked` means a key, an app or a decision is missing. Order follows `roadmap.md`.

## 1. Identity, brand and memory

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 1.1 | Email signup, login, logout, session | Done | A person signs in and sees only their own data |
| 1.2 | Brand create, one identity per brand | Done | Two brands never share a row |
| 1.3 | Profile summary and voice notes | Done | The summary saves and reloads |
| 1.4 | Sources with links | Done | A source keeps its URL and title |
| 1.5 | Claims with a source, accept and reject | Done | An accepted claim needs a source |
| 1.6 | Memory rows with full-text search | Done | A search for a phrase returns the saved fact |
| 1.7 | Context builder with five purposes | Done | Plan, draft, reply, report and chat each get their own context |
| 1.8 | Memory UI with source and history | Done | A person can see, add, edit and remove a memory row; an edited row keeps the old one as superseded |
| 1.9 | Password reset mail | On hold (Resend deferred) | A reset link arrives and works |
| 1.10 | Onboarding profile assistant | Done | A few details fill the summary, voice notes, a source, proposed claims and boundary memory for a personal, company or community brand |
| 1.11 | Public link reading in onboarding | Done | A public page and a GitHub profile fill link sources under one 15 s budget; LinkedIn and X links are saved but not read; private addresses are refused; a flagged page is logged and not used |

## 2. Strategy and direction

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 2.1 | Positioning, pillars, cadence | Done | Saved per brand |
| 2.2 | Goals with a measure and a date | Done | An active goal drives the plan |
| 2.3 | Audience segments with keywords | Done | The plan names the audience |
| 2.4 | Strategy versioning and change history | Done | A change keeps the old version |
| 2.5 | Monthly strategy check | Done | A report recommends one change or says keep going |
| 2.6 | Chat instruction becomes a change | Done | The diff is shown, then the next plan uses it |

## 3. Planning and content

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 3.1 | Weekly plan from saved rows | Done | Tasks with a reason, platform and date |
| 3.2 | Approve or skip a task | Done | Status changes and stays |
| 3.3 | Model-written briefs and drafts | Done (model limited) | A draft uses memory and cites the claim |
| 3.4 | Draft checks: length, facts, topics, duplicate | Done | A blocked draft cannot reach approval |
| 3.5 | Plan learns from last week | Done | A rejected topic does not return |
| 3.6 | Calendar and due publishing | Done (publishes when keys and an account exist; otherwise asks) | A due draft publishes or asks on time |
| 3.7 | Draft from a task with versions | Done | Each save raises the version |
| 3.8 | Approval request and decision record | Done | Decision row, status and audit line |
| 3.9 | Copy and mark as handed off | Done | Text copies, status `handoff`, audit line |

## 4. Research and people

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 4.1 | Tavily search and extract with cache | Done | A search returns sources, cached for a day |
| 4.2 | Topic watch per pillar | Done | One query per pillar per day, cached for the day |
| 4.3 | People discovery with a reason and source | Done | Eight people saved, each with an openable link |
| 4.4 | Shortlist with stage and next step | Done | A saved person has a stage and a next step; both save and reload |
| 4.5 | Outreach drafts | Done | A message draft waits for approval |
| 4.6 | Follow-up due list | Done | People with no touch in 10 days appear |
| 4.7 | Opportunity list | Done | An opportunity has a source, a reason and a status |

## 5. Accounts and publishing

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 5.1 | X OAuth app and token refresh | Built; keys and callback URL saved, live connect test pending (X app not attached to a Project) | A test account connects and posts |
| 5.2 | LinkedIn app, `w_member_social` | Built; keys and callback URL saved, live connect test pending | A test account connects and posts |
| 5.3 | Token vault, AES-256-GCM | Done | No plain token in any table or log |
| 5.4 | Reconnect flow | Done (manual token save) | A dead token pauses the account and asks |
| 5.5 | Capability table used by the plan | Done | The plan respects open and closed actions |
| 5.6 | Post metrics capture | Done (manual; API later) | Each published post stores its numbers |

## 6. Autonomy

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 6.1 | Mode setting per brand | Done | The mode saves and writes an audit row |
| 6.2 | Per-action permission table | Done | Every action has `auto`, `ask` or `off` |
| 6.3 | Permission gate before public tools | Done | A call outside permission cannot run |
| 6.4 | Limits: daily, weekly, per person, quiet hours | Done | A breach stops the action and records it |
| 6.5 | Automatic action with a policy decision row | Done | An `auto` post is traceable to its rule |
| 6.6 | Pause per brand and per account | Done | Pause holds the queue, resume continues |
| 6.7 | Earned autonomy after 20 clean drafts | Done | The offer appears only with evidence |

## 7. Runs, chat and reports

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 7.1 | Activity page with every recorded event | Done | Runs, requests, decisions, handoffs and audit rows, newest first |
| 7.2 | Durable queue with lease and retry | Done on the dev worker; production deploy blocked (Trigger.dev org needs a card on file) | A killed worker resumes without a duplicate |
| 7.3 | Scheduled daily and weekly runs | Done on the dev worker; production deploy blocked (Trigger.dev org needs a card on file) | A run happens with no browser open |
| 7.3a | Trigger.dev wiring and one test task | Done in dev: project `proj_frdruycwigupvgpvswaf`, `persona-check` completed 2026-12-25; production prod env vars set; prod deploy built and uploaded, blocked by the card check | `persona-check` succeeded on the dev worker |
| 7.4 | Run budgets | Done | A run stops at the step and token limit |
| 7.5 | Chat thread per brand | Done | A message changes a plan and shows the diff |
| 7.6 | Daily line and weekly review page | Done | The week is readable in one screen |
| 7.7 | Weekly mail | On hold (Resend deferred) | One mail arrives with the review |
| 7.8 | Notifications for decisions, failures, reports | Done | A notice appears once, not twice |

## 8. Safety and compliance

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 8.1 | Approval gate | Done | No draft leaves without a decision |
| 8.2 | Source-only facts | Done | A draft with an unsaved fact is blocked |
| 8.3 | Prompt injection defence | Done | A page instruction is ignored and logged |
| 8.4 | Rate limits per user and brand | Done | A burst is rejected, not queued forever |
| 8.5 | Audit review in the UI | Done | Every public action shows its rule and time |
| 8.6 | RLS isolation test after each migration | Done, repeat | Two accounts cannot see each other |

## 9. Product polish and launch

| # | Task | State | Done when |
| --- | --- | --- | --- |
| 9.1 | Onboarding checklist | Done | A new brand sees the next step |
| 9.1a | Profile assistant (AI fill) | Done | A few details fill the profile; claims wait for acceptance |
| 9.2 | Empty and error states | Done | No page shows a blank panel |
| 9.3 | Mobile and keyboard pass | Done (new pages checked at 390px; tab order and labels checked) | Every page works at 390px and without a mouse |
| 9.4 | Settings: timezone, quiet hours, delete | Done | A person can remove their data |
| 9.5 | Sentry and PostHog | On hold (deferred by owner) | An error and a funnel event arrive |
| 9.6 | Backups, restore, uptime | Partly: script, health route and doc done; restore drill and alert not run | A restore works and an alert fires |
| 9.7 | Legal pages and custom domain | Partly: legal pages done; custom domain not started | Terms, privacy, deletion and a domain exist |
| 9.8 | Pricing and billing | After v1 | A person can pay and limits apply |

## The MVP definition of done

1. Sign up, brand, connected account. **Sign up and brand done. Account OAuth path built; keys and callback URL saved; live connect test pending (X app not attached to a Project).**
2. Strategy and a weekly plan with a reason per task. **Done from saved rows.**
3. Research returns real sources. **Done.**
4. A model-written draft passes the checks. **Path built; the free model is rate-limited.**
5. One draft published through the API, or handed off. **Handoff done. API path built and passed mock checks; keys and callback URL saved; live connect test pending.**
6. A rejection changes the next plan. **Done.**
7. Weekly review page and mail. **Page done; mail on hold (Resend deferred).**
8. A chat message changes the topic focus. **Done.**
9. Pause stops the next run without losing work. **Done.**
10. Every public action traces to a permission and a decision. **Done in code; real publish path waits on the live connect test.**

Steps 1 (OAuth built, keys missing), 2, 5 (handoff works; API path built) and 10 (decisions) work today. The rest is the build between here and the MVP.
