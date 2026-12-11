# Project state

The verified state of the project. Update it when a milestone changes what is true here.
Tasks live in [`TASKS.md`](TASKS.md), decisions in [`DECISIONS.md`](DECISIONS.md),
session context in [`handoffs/`](handoffs/). The full delivery record, with test evidence,
is [`FINAL_DELIVERY.md`](FINAL_DELIVERY.md).

| | |
|---|---|
| **Last verified** | 2026-12-10 |
| **Branch** | `claude/funny-heisenberg-470aep` — final completion PR **#16** into `main` |
| **Based on** | `main` at `a4320b9` (merge of PR #14); PR #15 merged into the branch (`44d5580`) |
| **Verified by** | Final completion session (Claude Code, cloud) |
| **CI** | `build` runs on PR #16 (see the PR) |

**Legend:** ✅ verified (checked in code, CI or a command) · ⚠️ partial · ❌ missing or broken ·
❓ unverified (claimed or assumed; no evidence in the repo) · ⛔ blocked / conditional.

## Team

| | Who | Area |
|---|---|---|
| **D1** — Design & Frontend | MaxStatsITSolutions | Creative direction, design system, homepage, motion, presentation, QA |
| **D2** — Data & Integration | Berkay Emin (berkluciano) | Supabase, auth, database, Storage, RLS, Studio and Explore logic, deployment |

**Final completion (2026-12-10):** D1 took over **all remaining implementation**, including every
open D2 task, through a Claude Code session working from D1's final completion directive (DEC-023).
D2's earlier merged work (auth, migrations `001`/`002`, Projects CRUD, the Explore `&` fix) is
preserved; no work by D2 after 2026-12-04 is claimed here.

## Milestones (spec §18)

| | Milestone | State | Evidence |
|---|---|---|---|
| M0 | Idea and constraints approved | ❓ | No record of mentor sign-off in the repo |
| M1 | Scaffold + CI | ✅ | PR #1, #6; CI `build` |
| M2 | Design system + layout | ✅ | `src/theme/`, `docs/DESIGN_SYSTEM.md` |
| M3 | Homepage + before/after | ✅ | PR #8, #14; slider checked with mouse, keyboard, touch |
| M4 | Explore gallery | ✅ | PR #16 — one catalogue on shared codes, WebP concepts, drawn studies |
| M5 | Studio wizard | ✅ code · ❓ real save | PR #16 — mocked journey 74/74 |
| M6 | Supabase Auth + RLS schema | ✅ code · ⚠️ policies checked locally · ❓ real two-account check | Migrations `001`–`003`; `supabase/tests/local/` |
| M7 | Projects CRUD + private Storage | ✅ code · ❓ real Supabase | PR #16 — mocked journey |
| M8 | 3D polish | ✅ | PR #16 — lazy React Three Fiber model with drawing fallback (DEC-025) |
| M9 | QA, docs, deployment, demo | ✅ QA + docs · ⛔ deployment | `FINAL_DELIVERY.md`; hosting undecided (DEC-014) |
| M10 | AI provider integration (optional) | ⛔ conditional | Needs mentor approval + secure key handling (DEC-012) |

## Screens

| Screen | URL | State |
|---|---|---|
| Home | `#/` | ✅ Drawing-set homepage, lens, full sheet, comparison, styles index |
| Explore | `#/explore` | ✅ Search, filters, concept sheets, comparison, start a project |
| How it works | `#/how-it-works` | ✅ Five chapters, comparison, 3D model, real-vs-demo panel |
| Studio | `#/studio` | ✅ Four-step Formik wizard, drafts, photo, idempotent save |
| Sign in | `#/sign-in` | ✅ Magic link, errors, cooldown, return; diagnostics only in `npm run dev` |
| My projects / Project | `#/projects`, `#/projects/<id>` | ✅ Register, sheet, signed photo, edit, delete |
| Account | `#/profile` | ✅ Identity, session, project count, sign-out |
| Privacy | `#/privacy` | ✅ Ten clauses; owner confirmations marked "To confirm" |

## Verified facts (2026-12-10)

- `npm ci`, `npm run lint` (oxlint, 0 warnings), `tsc -b` and `npm run build` pass.
- First-load JavaScript is 524.3 kB raw / 172.9 kB gzip (was one 675.2 / 208.3 kB chunk). Screens,
  the Supabase SDK and the 3D model (928.4 / 246.7 kB) load on demand; Vite's size warning
  remains for the lazy 3D chunk only.
- `package.json` and `package-lock.json` are unchanged from `main`; no forbidden library is used.
  `three` and `@react-three/fiber` are now used (lazy 3D); `@mui/icons-material` is used.
- Studio saves stable codes (`living-room`, `japandi`, `2k-5k`, …); labels are derived
  (`src/content/taxonomy.ts`), and legacy labels in old rows and drafts are understood.
- Migration `003_stable_codes.sql` is prepared and tested on local PostgreSQL 16; **not executed on
  any Supabase project**.
- Policy-level RLS and Storage isolation verified on local PostgreSQL 16 with Supabase stand-ins
  (`supabase/tests/local/`): user B cannot read, change, delete or create user A's rows or photos;
  anonymous access is refused.
- Mocked end-to-end journey (Playwright, Supabase mocked at the network layer): 74/74 checks (scripts in `qa/browser/`).
- Responsive and structure sweep: 9 screens × 6 widths (360–1920 px): no overflow, one `h1` and one
  `main` each, no unlabelled images or buttons, no heading skips, touch targets ≥ 44 px.
- Keyboard focus is visible on every button (fixed in PR #16; before, MUI hid it on 86 of 90 stops).
- Reduced motion (OS setting and site toggle) leaves no hidden content and no looping animation.
- The connection-check panel is only in `npm run dev`; it is not in `dist/`.
- `.gitignore` covers `.env`, `.env.*`, `*.env`; only `.env.example` is tracked. The repository is public.
- Branch protection on `main` (read via the GitHub API, 2026-12-10): 1 approval, stale approvals
  dismissed, required check `build`, up-to-date branches, conversation resolution, enforced for
  admins, no force pushes or deletions; merge commits only (squash and rebase disabled).
- PR #15 is open as a draft; its commits are contained in PR #16.

## Unverified — do not assume

- The app against **real Supabase**: magic-link email, Studio save, Projects CRUD, signed URLs.
  The cloud session that set up the dev project could not reach `*.supabase.co` over HTTP.
- Storage **delete** through the Storage API with two accounts (Supabase blocks SQL deletes on storage tables).

## Dev Supabase project (verified 2026-12-11, through the Supabase connector)

- New free project `visionary-dev` (ref `lnusuerqxmjdsjikmfaj`, eu-central-1) in the team's own organization.
- `001_projects.sql` and `002_storage.sql` applied (002 without its own `begin`/`commit`; the tool wraps each
  migration in a transaction). `003` **not** applied.
- Read back: RLS on, 4 own-row policies on `projects`, 3 own-folder policies on `storage.objects` (all `authenticated`),
  bucket `room-uploads` private, 10 MB, JPEG/PNG/WebP. Supabase security advisor: no issues.
- Two-account check at database level (SQL as `authenticated` A / B and `anon`, rolled back, nothing left behind):
  A sees own row and photo; B select/update/delete of A's row = 0; B listing A's folder = 0; B insert as A, B upload
  into A's folder, A insert for B and anon insert all refused; anon sees 0 rows and 0 photos; A's row and photo intact.
- Not set by the connector: Authentication → URL Configuration redirect URLs (dashboard only).
- Built-in email only sends to members of the Supabase organization's team until custom SMTP is configured.
- Safari, Firefox, real phones, screen readers; Lighthouse scores (not run).
- Any mentor approval not listed as approved in `DECISIONS.md`.
- Licensing of the interior images: provenance is **reported** (generated by D1 with ChatGPT), not verified (DEC-011).

## Known issues

| # | Issue | Task |
|---|---|---|
| 1 | Library warning `THREE.Clock … deprecated` when the 3D model loads (R3F 9.8 + three 0.187) | needs a dependency update (team + mentor) |
| 2 | Vite chunk-size warning for the lazy 3D chunk | accepted (DEC-025) |
| 3 | Google Fonts load from Google | DEC-010 · optional self-hosting |
| 4 | Some commit subjects on the branch cite task IDs that do not match `TASKS.md` | mapping in `FINAL_DELIVERY.md` §18 |

## Blockers and risks

| Blocker / risk | Impact | Task |
|---|---|---|
| App not yet run against the dev Supabase project | Magic link, save, signed URLs unverified | I-02, I-06 |
| Migration 003 needs approval to run | Old rows keep labels until run (the app handles both) | I-09 |
| Hosting and production key ownership undecided | Blocks deployment | S-01, I-07, DEC-014 |
| Image provenance only self-reported | Spec §6.3 asks for provable licence | DEC-011 |
| Privacy facts to confirm (controller, region, retention) | Privacy screen marks them "To confirm" | S-05 |

## Current priorities

1. Review and merge PR #16.
2. **I-02 / I-06**: two-account check and real end-to-end on the dev Supabase project.
3. **I-09**: run migration 003 (dev, then production) after approval.
4. **S-01 / S-05**: mentor answers and Privacy confirmations; then **I-07** deployment.
