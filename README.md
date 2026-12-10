# VISIONARY

A digital interior studio. Explore six interior directions, compare an empty room with a
finished concept, and keep a private project for your own room — drawn as an architect's sheet set.

**Stack:** React · TypeScript (strict) · Vite · Material UI · Formik · Redux Toolkit · Supabase
(Postgres, Auth, private Storage) · Three.js / React Three Fiber for one lazy 3D model.
No Next.js, no router library, no own backend.

> Concept images are pre-made **demonstrations** of a sample room. Nothing is generated from your
> photo; real AI generation is conditional on mentor approval (DEC-012).

## Quick start

```bash
npm ci
npm run dev            # http://localhost:5173
```

Without `.env.local` the site runs in **demo mode** (accounts and projects are switched off).
To connect Supabase, copy `.env.example` to `.env.local`, fill in the two public values and run the
migrations — see [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

| Script | What it does |
|---|---|
| `npm run dev` | Development server (includes the Supabase connection panel on Sign in) |
| `npm run lint` | oxlint (CI) |
| `npm run build` | Type check + production build into `dist/` (CI) |
| `npm run preview` | Serve `dist/` on http://localhost:4173 |

## Screens

`#/` Home · `#/explore` Explore · `#/how-it-works` How it works · `#/studio` Studio ·
`#/sign-in` Sign in · `#/projects` My projects · `#/projects/<id>` Project · `#/profile` Account ·
`#/privacy` Privacy

## Docs

| | |
|---|---|
| Final delivery (status, tests, deployment, demo script) | [`docs/FINAL_DELIVERY.md`](docs/FINAL_DELIVERY.md) |
| Presentation checklist and connecting the dev Supabase project | [`docs/PRESENTATION.md`](docs/PRESENTATION.md) |
| Browser checks (Playwright, run outside the project dependencies) | [`qa/browser/README.md`](qa/browser/README.md) |
| Specification | [`docs/VISIONARY_PROJECT_DOCUMENTATION_v4.md`](docs/VISIONARY_PROJECT_DOCUMENTATION_v4.md) |
| Supabase setup, migrations, two-account RLS check | [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) |
| Design system | [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) |
| How we work | [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`docs/TEAM_WORKFLOW.md`](docs/TEAM_WORKFLOW.md) |
| Current state · tasks · decisions | [`docs/PROJECT_STATE.md`](docs/PROJECT_STATE.md) · [`docs/TASKS.md`](docs/TASKS.md) · [`docs/DECISIONS.md`](docs/DECISIONS.md) |
| Session handoffs | [`docs/handoffs/`](docs/handoffs/) |
| Rules for AI assistants | [`CLAUDE.md`](CLAUDE.md) |
