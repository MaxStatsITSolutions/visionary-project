# Team workflow

How the two of us split the work and keep `main` stable. Commands are in `CONTRIBUTING.md`;
product rules in `docs/VISIONARY_PROJECT_DOCUMENTATION_v4.md`; current status in
`docs/PROJECT_STATE.md`; work items in `docs/TASKS.md`.

## Final completion (2026-12-10)

For the final delivery D1 took over **all remaining implementation**, including the open D2 tasks,
through a Claude Code session (DEC-023). The final directive allowed one pull request (#16) for
all remaining tasks instead of one per task. The split below stays as the record of who owned what
and as the rule for any later work; shared contracts still change only by agreement, and every
merge still needs the other developer's (or another reviewer's) approval.

## Who owns what

| | Developer | Owns |
|---|---|---|
| **D1** | MaxStatsITSolutions — Design & Frontend | Creative direction, design system, homepage, motion, presentation of all screens, responsive design, accessibility, performance and code splitting, 3D strategy, final visual QA |
| **D2** | Berkay Emin (berkluciano) — Data & Integration | Supabase Auth, database, migrations, Storage, RLS checks, Studio and Explore business logic, data contracts, deployment and production configuration |

Roles, not silos: both review each other's pull requests.

| Area | Main files | Owner |
|---|---|---|
| Theme, tokens, layout, drawing sheet, motion, homepage | `src/theme/`, `src/components/`, `src/motion/`, `src/screens/home/` | D1 |
| Auth, Supabase client, dev-only connection panel | `src/features/auth/`, `src/lib/`, `src/features/devtools/` | D2 |
| Studio logic, save, validation | `src/features/studio/` (except presentation) | D2 |
| Projects data and services | `src/features/projects/projectsService.ts`, `useSignedPhoto.ts` | D2 |
| Codes, catalogue and filter logic | `src/content/taxonomy.ts`, `src/content/concepts.ts`, `src/content/styles.ts` | D2 (codes) · D1 (labels, visuals) |
| 3D model | `src/features/room3d/` | D1 |
| Screen presentation (Explore, Studio, Projects, Profile, Privacy, How it works) | `src/screens/`, feature `components/` | D1 (layout, theming) with D2 (data, behaviour) |
| Migrations, local policy tests, CI | `supabase/migrations/`, `supabase/tests/local/`, `.github/workflows/` | D2 |

**Split rule:** data contracts and behaviour belong to D2; how it looks belongs to D1.
- **Profile:** D2 provides auth/data logic, D1 builds the presentation.
- **Explore:** D2 owns the catalog and integration logic, D1 owns visual consistency and theming.

## Shared contracts — coordinate first

Neither developer rewrites these alone. Agree in the task (or a PR comment) **before** opening the PR,
and list the dependency in `docs/TASKS.md` → "Shared-file dependencies".

- `src/App.tsx` (screen switch, layout shell)
- Navigation: `src/features/navigation/`, `src/types/navigation.ts`
- Auth state: `src/features/auth/`, `src/store/index.ts`
- Style, room and budget codes: `src/content/taxonomy.ts`, `src/content/styles.ts`, `src/content/concepts.ts`, `src/features/studio/constants.ts`
- Project data types (`Project`, `StudioFormValues`)
- Supabase schema (`supabase/migrations/`)
- Shared UI in `src/components/` and the theme
- `package.json` / `package-lock.json` (also needs mentor approval for new dependencies)

Changes to shared files go in small PRs that do one thing.

## Pull requests

- Base is **`main`**; one task → one branch → one PR. Name the task ID in the title (e.g. `I-01: …`).
- Merge only with green CI, one approval from the other developer and resolved conversations.
- Merge with a **merge commit** — not squash, not rebase (DEC-017).
- Stacked work targets the earlier branch first and is re-targeted to `main` after it merges.
- Never push directly to `main`. Branch protection is on (S-02): 1 approval, required `build`,
  up-to-date branch, resolved conversations, enforced for admins, no force pushes or deletions.

## Milestone end (every PR that finishes a task)

1. `npm run lint` and `npm run build` pass.
2. Relevant tests: browser at 360 / 768 / 1440 px, keyboard, reduced motion; two-account RLS check for data changes.
3. Update `docs/TASKS.md`, and `docs/PROJECT_STATE.md` if a verified fact changed; new decisions in `docs/DECISIONS.md`.
4. Replace the "Latest" section of your handoff in `docs/handoffs/`.
5. Say what was **not** verified (e.g. real Supabase).

## Open questions for the mentor

Tracked as S-01 in `docs/TASKS.md`; answers go into `docs/DECISIONS.md`.
