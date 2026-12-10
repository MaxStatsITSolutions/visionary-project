# VISIONARY — rules for Claude Code (and any AI assistant)

The spec is `docs/VISIONARY_PROJECT_DOCUMENTATION_v4.md`. If anything here conflicts
with the mentor's email or that document, the mentor and the document win.
Read only the spec sections your task needs; do not re-read the whole spec or repo each session.

## Strict stack

- React + TypeScript (strict) + Vite
- Material UI (one theme in `src/theme/`), Emotion only as MUI's peer dependency
- Formik for every form, validated with Formik's built-in `validate` (no Yup)
- Supabase: Postgres, Auth (magic link) and **private** Storage, via `@supabase/supabase-js`
- Redux Toolkit for shared state (`navigation`, `auth`, …), local state/hooks otherwise

Allowed exceptions: Three.js / React Three Fiber for 3D (used once: the lazy room model on
How it works, kept out of the initial bundle, DEC-025); an external AI image API
**only after mentor approval** and only behind a safe server-side proxy.

URLs are hash routes kept in step with the `navigation` slice (DEC-020); stored room, style and
budget values are the stable codes in `src/content/taxonomy.ts` (DEC-022).

## Never introduce

- Next.js, App Router, Pages Router, API routes, SSR
- Tailwind, GSAP, Motion, Lenis, React Router, Yup, React Hook Form
- Express / Nest / any own backend server, Firebase, Prisma, Stripe
- **Any new dependency without mentor approval.** `package.json` changes need a team decision.

## Secrets

- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` may be in `VITE_*` (they are public).
- Never put a `service_role` key, database password or AI key in the repo or in `VITE_*`.
- `.env.local` is git-ignored. Keep it that way.

## Security

- Row Level Security is the real protection, not hidden buttons. Every table with user data has RLS.
- Photos live in the private `room-uploads` bucket under `<user_id>/<project_id>/…` and are shown with short-lived signed URLs.
- After any change to data access, run the two-account RLS check in `docs/SUPABASE_SETUP.md`.

## Session protocol

**Start of a session**
1. `git status`, current branch, `git fetch origin` and the latest `origin/main` SHA.
2. Read this file, then `docs/PROJECT_STATE.md` and `docs/TASKS.md`.
3. Read your handoff: `docs/handoffs/DESIGN_HANDOFF.md` (D1) or `INTEGRATION_HANDOFF.md` (D2).
4. Read only the spec and `docs/DECISIONS.md` entries relevant to the task.
5. Name the task ID and its scope before editing. If it touches a shared contract
   (see `docs/TEAM_WORKFLOW.md`), confirm the coordination first.

**End of a milestone**
1. `npm run lint` and `npm run build` pass (CI runs the same).
2. Relevant tests: UI at 360 / 768 / 1440 px, keyboard focus, reduced motion;
   two-account RLS check (`docs/SUPABASE_SETUP.md`) after any data-access change.
3. Update what changed: task status in `TASKS.md`; verified facts in `PROJECT_STATE.md`;
   new or changed decisions in `DECISIONS.md` (never invent mentor approvals; supersede, don't rewrite).
4. Replace the "Latest" section of your handoff (concise; no transcripts). State what was and was not verified.
5. Recommend whether the next task needs a fresh Claude session.

## Workflow

- Work on a branch (`feature/…`, `fix/…`, `docs/…`, `chore/…`, or the cloud's `claude/…`), never on `main`.
- One task per pull request into `main`; merge commits only, after green CI and one review.
- D1 owns presentation, D2 owns data and integration; shared contracts change only by agreement.
  Since 2026-12-10 D1 also holds the remaining D2 implementation work, and the final completion
  pull request bundles several tasks in logical commits (DEC-023).
- Report test results honestly. Never push to `main`, merge, change repo settings, delete branches
  or run database migrations without explicit approval.

## Where things are

| Path | What |
|---|---|
| `src/screens/` | Whole screens (Home, Auth, Studio, Projects, …) |
| `src/features/<name>/` | Feature logic: Redux slices, Supabase services, feature components |
| `src/features/room3d/` | Lazy 3D room model (Three.js / R3F) and its drawing fallback |
| `src/features/devtools/` | Supabase connection panel, development builds only |
| `src/components/` | Shared UI (layout, drawing sheet, gallery, common states) |
| `src/content/` | Editable content: styles, revisions/notes, room geometry, data codes (`taxonomy.ts`), concept images |
| `src/theme/` | Design tokens and the MUI theme |
| `src/motion/` | Animation engine, reduced-motion preference and toggle |
| `supabase/migrations/` | SQL migrations (run in the Supabase SQL editor) |
| `supabase/tests/local/` | Local PostgreSQL rehearsal of the policies and migration 003 (never a real project) |
| `qa/browser/` | Playwright scripts (mocked Supabase); Playwright is not a project dependency |
| `docs/PRESENTATION.md` | Presentation checklist, connecting the dev Supabase project |
| `docs/FINAL_DELIVERY.md` | Final delivery: status, test evidence, deployment, demo script, manual actions |
| `docs/DESIGN_SYSTEM.md` | Tokens, sheet language, components, motion, accessibility |
| `docs/PROJECT_STATE.md` | Verified current state, blockers, priorities |
| `docs/TASKS.md` | Task IDs, owners, status, acceptance criteria, shared-file dependencies |
| `docs/DECISIONS.md` | Decisions and their approval status |
| `docs/handoffs/` | Latest session context per developer |
| `docs/TEAM_WORKFLOW.md` | Ownership, coordination, PR rules |
| `docs/` (other) | Spec, Supabase setup + RLS check |
