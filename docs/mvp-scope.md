# MVP scope

## In

| Area | Included |
| --- | --- |
| Site | Landing page with honest copy and a link to the repo |
| Auth | Email and password, session, password reset |
| Brands | One user, many brands, strict isolation |
| Profile | Manual intake, source links, claim review |
| Memory | Saved facts, full-text search |
| Strategy | One goal, two audiences, positioning, cadence |
| Planning | Weekly plan, 3 to 7 tasks, approve or skip |
| Content | Drafts for X and LinkedIn, version history, approval |
| Publish | API publish where allowed, otherwise copy-ready handoff |
| People | Search by keywords, save a person, note the next step |
| Activity | Per-run log, weekly summary |
| Jobs | Weekly plan, run queue, weekly report |
| Safety | Approval gate, autonomy policy, audit log |

## Out

- Payments and plans.
- Teams and shared brands.
- Mobile apps.
- Auto-follow, auto-like, auto-DM.
- Bulk outreach.
- Analytics from other tools.
- CRM sync.
- Content in languages other than English at launch.
- Images and video generation.

## Definition of done for the MVP

1. A new user signs up, creates a brand and finishes a profile.
2. The agent produces a weekly plan with drafts.
3. The user approves one draft and rejects one.
4. The approved draft is published through a real API, or handed off with a copy action.
5. The activity page shows both actions, with times and results.
6. No public action exists without a decision record.

If any of the six steps needs a manual database edit, the MVP is not done.

## Known limits to state in the UI

- X search needs a paid tier. The app offers manual search until then.
- LinkedIn exposes no people search or messaging. Those tasks become manual.
- Token refresh depends on each platform. A failed refresh shows a reconnect prompt.
