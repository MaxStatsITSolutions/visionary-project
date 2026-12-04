## What and why

<!-- One or two sentences. Task ID from docs/TASKS.md (e.g. I-01). Link the issue if there is one: Closes #… -->

## How to test

<!-- Steps a reviewer can follow. Say what you could NOT test (e.g. real Supabase). -->

## Checklist (spec §16.3)

- [ ] No unapproved libraries; no Next.js, React Hook Form, Tailwind or own backend
- [ ] `npm run lint` and `npm run build` pass
- [ ] Checked on mobile and desktop (360 / 768 / 1440 px)
- [ ] Data changes: RLS and ownership checked with two accounts
- [ ] New environment variables are documented in `.env.example`
- [ ] No secrets, personal photos or passwords in the repo
- [ ] Docs updated if behaviour changed
- [ ] Shared contracts (App, navigation, auth, styles, project types, schema, shared UI) agreed with the other developer
- [ ] `docs/TASKS.md` status updated; `PROJECT_STATE.md` / `DECISIONS.md` if facts or decisions changed
- [ ] Handoff "Latest" section updated (`docs/handoffs/`)
