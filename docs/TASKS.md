# Tasks

One row per task in the index; details below. Update the status in **both** places in the
same PR that changes it.

**Statuses:** `TODO` · `IN_PROGRESS` · `BLOCKED` · `REVIEW` (PR open) · `DONE` (merged into `main`)
**Priority:** P0 (urgent / blocking) · P1 (this milestone) · P2 (next) · P3 (later)
**Owners:** D1 = MaxStatsITSolutions (Design & Frontend) · D2 = berkluciano (Data & Integration) · Admin = repository admin
**IDs:** `S-` shared · `I-` integration (D2) · `D-` design (D1). Never reuse an ID; mark dropped tasks `DONE` with "dropped" in the notes.

## Index

| ID | Title | Owner | Pri | Status | Depends on | PR |
|---|---|---|---|---|---|---|
| S-00 | Persistent context and team reorganization | D1 | P0 | REVIEW | — | this branch |
| S-01 | Record mentor decisions (Redux use, icons, fonts, images, hosting) | D1 + D2 | P1 | TODO | — | — |
| S-02 | Branch protection and merge strategy on `main` | Admin | P0 | TODO | — | — |
| S-03 | Shared style and room code contract | D1 + D2 | P1 | TODO | — | — |
| S-04 | Decide on stale merged branches | D1 + D2 | P3 | TODO | S-02 | — |
| I-01 | Remove or restrict the public connection check | D2 | P1 | TODO | — | — |
| I-02 | Two-account RLS check (database + Storage) on real Supabase | D2 | P1 | BLOCKED | dev project access | — |
| I-03 | Store stable style codes instead of display names | D2 | P1 | TODO | S-03 | — |
| I-04 | Review and land the Explore `&` placeholder fix | D2 | P1 | TODO | — | branch `fix/explore-image-ampersand` |
| I-05 | Unify the Explore catalog with the shared style data | D2 | P2 | TODO | S-03, I-04 | — |
| I-06 | End-to-end real Supabase check: sign-in, Studio save, Projects CRUD | D2 | P1 | BLOCKED | dev project access | — |
| I-07 | Deployment and production Supabase configuration | D2 | P2 | BLOCKED | S-01 (hosting) | — |
| I-08 | Profile data and auth edge cases | D2 | P2 | TODO | — | — |
| D-01 | Visual review of the restored before/after slider | D1 | P1 | TODO | — | #14 |
| D-02 | How it works screen | D1 | P2 | TODO | — | — |
| D-03 | Profile screen presentation | D1 | P2 | TODO | I-08 | — |
| D-04 | Privacy screen | D1 | P2 | TODO | input from D2 | — |
| D-05 | Explore and Sign-in visual consistency and theming | D1 | P2 | TODO | I-01, I-05 | — |
| D-06 | Accessibility audit | D1 | P2 | TODO | — | — |
| D-07 | Responsive QA (360 / 375 / 768 / 1024 / 1440) | D1 | P2 | TODO | — | — |
| D-08 | 3D strategy | D1 | P3 | TODO | S-01 | — |
| D-09 | Bundle optimization and code splitting | D1 | P2 | TODO | — | — |
| D-10 | Final visual QA | D1 | P3 | TODO | all P1/P2 | — |
| D-11 | `docs/DESIGN_SYSTEM.md` and media provenance record | D1 | P2 | TODO | — | — |

## Shared-file dependencies

Changing any of these needs agreement from the other developer **before** the PR (see `TEAM_WORKFLOW.md`).

| Shared contract | Files | Touched by |
|---|---|---|
| Style / room codes | `src/content/styles.ts`, `src/features/studio/constants.ts`, `src/types/explore.ts`, `src/data/exploreCatalog.ts`, `projects` columns | S-03, I-03, I-05, D-05 |
| Navigation | `src/App.tsx`, `src/features/navigation/navigationSlice.ts`, `src/types/navigation.ts` | I-01, I-05, I-08, D-02, D-03, D-04, D-09 |
| Auth state | `src/features/auth/*`, `src/store/index.ts`, `AuthScreen.tsx` | I-01, I-08, D-03, D-05 |
| Project data types | `src/features/projects/projectsService.ts` (`Project`), `src/features/studio/types.ts` | I-03, D-03 |
| Supabase schema | `supabase/migrations/*` | I-02, I-03 |
| Shared UI | `src/components/**`, `src/theme/**` | D-01, D-05, D-09 (D1 owns; D2 asks before changing) |
| Dependencies | `package.json`, `package-lock.json` | D-08, S-01 (team + mentor decision) |

---

## Shared

### S-00 · Persistent context and team reorganization
Owner D1 · P0 · REVIEW · PR: draft from `claude/vigilant-goodall-xhnypt`
- [ ] `PROJECT_STATE.md`, `TASKS.md`, `DECISIONS.md`, both handoffs exist and match `main`.
- [ ] `CLAUDE.md`, `TEAM_WORKFLOW.md`, `README.md`, PR template updated; spec unchanged.
- [ ] No product code, `package.json`, migration or settings change. Lint and build pass.

### S-01 · Record mentor decisions
Owner D1 + D2 · P1 · TODO
Ask the mentor and record the answer in `DECISIONS.md`: whether the current Redux use (navigation, auth,
connection check) is justified (DEC-004); `@mui/icons-material` (keep or remove); Google Fonts as an
external service (DEC-010); image provenance (DEC-011); hosting and who owns production keys (DEC-014);
3D scope (D-08).
- [ ] Each question has a recorded answer, date and source (meeting / email).
- [ ] No approval is recorded without such a source.

### S-02 · Branch protection and merge strategy (administrative)
Owner Admin · P0 · TODO · Not done by this PR — repository settings are not changed by Claude.
GitHub → Settings → Branches (or Rules) for `main`, and Settings → General → Pull Requests:
- [ ] Require a pull request before merging.
- [ ] Require 1 approval.
- [ ] Require status check `build` (CI) to pass.
- [ ] Block direct pushes to `main` (include administrators where supported).
- [ ] Require conversation resolution before merging.
- [ ] Allow merge commits; **disable squash merging and rebase merging**.
- [ ] Verified by an attempted direct push being rejected, and noted in `PROJECT_STATE.md`.

### S-03 · Shared style and room code contract
Owner D1 + D2 · P1 · TODO · Blocks I-03, I-05
Agree one list of stable codes (e.g. `japandi`, `wabi-sabi`, …; `living-room`, `bedroom`, …) with display
labels, kept in one module. D2 owns codes and data meaning; D1 owns labels, descriptors and visuals.
- [ ] Decision recorded in `DECISIONS.md` (DEC-015) with the code list.
- [ ] Explore's extra styles ("Warm Minimalism", "Organic Modern") either added to the shared list or dropped.
- [ ] Budget ranges: decide whether they also get codes.

### S-04 · Decide on stale merged branches
Owner D1 + D2 · P3 · TODO
`docs/project-docs`, `feature/design-system`, `feature/projects`, `feature/supabase-auth`, `fix/main-build`
are fully merged. Deletion only after explicit agreement; nothing is deleted automatically.

## Integration (D2)

### I-01 · Remove or restrict the public connection check
Owner D2 · P1 · TODO · Shared: `App.tsx`, `store/index.ts`
`ConnectionCheckScreen` is shown publicly under the sign-in form. It reveals the Supabase host, the signed-in
email and schema hints, and adds a nested `<main>` and a second `h1`.
- [ ] Not rendered in production builds (e.g. only when `import.meta.env.DEV`), or removed.
- [ ] No nested `<main>`; one `h1` on the Sign-in screen.
- [ ] `docs/SUPABASE_SETUP.md` §4 updated to match.
- [ ] `npm run build` output does not show the check (verified with `npm run preview`).

### I-02 · Two-account RLS check on real Supabase
Owner D2 · P1 · BLOCKED (needs a dev Supabase project both developers can use)
- [ ] Every box in `docs/SUPABASE_SETUP.md` §5 checked, for the database **and** Storage.
- [ ] Date, project (dev, not prod) and result recorded in `PROJECT_STATE.md` and the integration handoff.
- [ ] No keys or user emails written into the repo.

### I-03 · Stable style codes instead of display names
Owner D2 · P1 · TODO · Depends S-03 · Shared: style contract, `Project` type, schema
- [ ] Studio saves the code (e.g. `japandi`), not `style.name`.
- [ ] Project list / sheet show the label derived from the code.
- [ ] A **proposed** migration `003_…sql` adds a check constraint and maps existing name values to codes.
      It is reviewed in a PR and **not executed** without explicit approval.
- [ ] Old local drafts with a display name are handled (validation already rejects unknown styles).
- [ ] Two-account RLS check re-run after the migration is applied (I-02).

### I-04 · Review and land the Explore `&` fix
Owner D2 · P1 · TODO · Branch `fix/explore-image-ampersand` (`66819e2`, no PR yet)
- [ ] The diff is reviewed first (it adds an `escapeXml` helper for SVG text).
- [ ] Branch updated with `main`; PR opened; lint and build pass.
- [ ] Both `&` titles show their placeholder images (browser check).

### I-05 · Unify the Explore catalog with the shared style data
Owner D2 · P2 · TODO · Depends S-03, I-04 · D1 reviews visuals
- [ ] Explore filters use the shared codes and labels (same as Studio and Home).
- [ ] Concepts use the real WebP images in `public/media/interiors/` where they exist; SVG placeholder stays as fallback.
- [ ] "Create Project" uses the `App` navigation callback (scroll to top, document title).
- [ ] Loading / empty / error states stay accessible.

### I-06 · End-to-end check against real Supabase
Owner D2 · P1 · BLOCKED (dev project access)
- [ ] Magic link sign-in and sign-out on `localhost:5173`.
- [ ] Studio save with and without a photo; row and object path `<user_id>/<project_id>/…` present.
- [ ] Projects list, sheet, edit, delete (row and photo removed); signed URL expires.
- [ ] Results recorded as verified in `PROJECT_STATE.md`.

### I-07 · Deployment and production Supabase configuration
Owner D2 · P2 · BLOCKED (hosting and key ownership: S-01)
- [ ] Separate production Supabase project, migrations applied after review.
- [ ] Site URL and redirect URLs set; only the two public `VITE_*` values in hosting env.
- [ ] Deployment documented in `docs/SUPABASE_SETUP.md` or a new deployment section.

### I-08 · Profile data and auth edge cases
Owner D2 · P2 · TODO · Shared: auth state, navigation · D1 builds the UI (D-03)
- [ ] A small data API for Profile (email, sign-out, session state) that D1 can render without touching Supabase.
- [ ] Expired session and signed-out Studio save show a clear message.

## Design (D1)

### D-01 · Visual review of the restored slider
Owner D1 · P1 · TODO · PR #14 · Do **not** reimplement the fix.
- [ ] Home and Explore sliders reviewed at 360 / 768 / 1440 px, with and without reduced motion.
- [ ] Handle, labels and focus ring match the drawing-set art direction; any change is visual only.

### D-02 · How it works screen
Owner D1 · P2 · TODO · Shared: adds a case in `App.tsx` (announce to D2)
- [ ] Replaces the placeholder; uses theme tokens, motion engine and reduced-motion fallback.
- [ ] No claim that demo images are generated from the user's photo (spec §3).

### D-03 · Profile presentation
Owner D1 · P2 · TODO · Depends I-08
- [ ] Renders D2's profile data API; no direct Supabase calls in presentation components.

### D-04 · Privacy screen
Owner D1 · P2 · TODO · Content input from D2 (what is stored, where, retention, deletion)
- [ ] Covers account email, private photos, deletion, Google Fonts, demo images, conditional AI (spec §17).
- [ ] Reviewed by D2 for factual accuracy.

### D-05 · Explore and Sign-in visual consistency
Owner D1 · P2 · TODO · Depends I-01, I-05
- [ ] Explore uses theme tokens instead of hard-coded hex colours.
- [ ] Heading hierarchy and landmarks correct on both screens.
- [ ] No change to catalog data or filter logic (D2 owns those).

### D-06 · Accessibility audit
Owner D1 · P2 · TODO
- [ ] Keyboard path through every screen, visible focus, skip link, landmarks, one `h1` per screen.
- [ ] Reduced motion respected everywhere; 44 px tap targets for primary actions.
- [ ] Findings filed as tasks or fixed.

### D-07 · Responsive QA
Owner D1 · P2 · TODO
- [ ] No horizontal overflow at 360 / 375 / 768 / 1024 / 1440 px on every screen.

### D-08 · 3D strategy
Owner D1 · P3 · TODO · Depends S-01
`three`, `@react-three/fiber`, `@types/three` are installed but unused.
- [ ] Decide: lazy-loaded 3D feature (spec §7 rules) or remove the packages (team + mentor decision).
- [ ] Decision recorded in `DECISIONS.md`.

### D-09 · Bundle optimization and code splitting
Owner D1 · P2 · TODO · Shared: `App.tsx` (announce to D2)
- [ ] Screens other than Home loaded with `React.lazy`; Vite size warning gone or explained.
- [ ] No new dependency.

### D-10 · Final visual QA
Owner D1 · P3 · TODO · Depends on all P1/P2 tasks.

### D-11 · Design system doc and media provenance
Owner D1 · P2 · TODO
- [ ] `docs/DESIGN_SYSTEM.md` (spec §9): tokens, typography, drawing-sheet components, motion rules — pointing to code, not copying it.
- [ ] Provenance table for `public/media/interiors/*` (tool, author, date, prompt notes) marked "reported, not formally verified".
