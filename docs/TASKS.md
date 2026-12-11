# Tasks

One row per task in the index; details below. Update the status in **both** places in the
same PR that changes it.

**Statuses:** `TODO` · `IN_PROGRESS` · `BLOCKED` · `REVIEW` (PR open) · `DONE` (merged into `main`)
**Priority:** P0 (urgent / blocking) · P1 (this milestone) · P2 (next) · P3 (later)
**Owners:** D1 = MaxStatsITSolutions (Design & Frontend) · D2 = berkluciano (Data & Integration) · Admin = repository admin
**IDs:** `S-` shared · `I-` integration · `D-` design. Never reuse an ID; mark dropped tasks `DONE` with "dropped" in the notes.

**Final completion (2026-12-10):** D1 took over every open D2 task (DEC-023); those rows show
"D1 (from D2)". All implementation finished in that session is in PR **#16**, which the final
directive allowed to cover many tasks at once. What still needs a person, an approval or real
Supabase access is `BLOCKED` or `TODO` below.

## Index

| ID | Title | Owner | Pri | Status | Depends on | PR |
|---|---|---|---|---|---|---|
| S-00 | Persistent context and team reorganization | D1 | P0 | REVIEW | — | #15 (contained in #16) |
| S-01 | Record mentor decisions (Redux use, URLs, fonts, images, hosting, 3D) | D1 | P1 | TODO | — | — |
| S-02 | Branch protection and merge strategy on `main` | Admin | P0 | DONE | — | settings (verified read-only) |
| S-03 | Shared style, room and budget code contract | D1 | P1 | REVIEW | — | #16 |
| S-04 | Decide on stale merged branches | D1 + D2 | P3 | TODO | — | — |
| S-05 | Confirm Privacy facts (controller, region, host, fonts, retention) | Owner | P1 | TODO | — | — |
| I-01 | Remove or restrict the public connection check | D1 (from D2) | P1 | REVIEW | — | #16 |
| I-02 | Two-account RLS check (database + Storage) on real Supabase | D1 (from D2) | P1 | IN PROGRESS | app run against dev project | — |
| I-03 | Store stable codes instead of display names | D1 (from D2) | P1 | REVIEW | S-03 | #16 |
| I-04 | Review and land the Explore `&` placeholder fix | D1 (from D2) | P1 | REVIEW | — | #16 |
| I-05 | Unify the Explore catalog with the shared style data | D1 (from D2) | P2 | REVIEW | S-03, I-04 | #16 |
| I-06 | End-to-end real Supabase check: sign-in, Studio save, Projects CRUD | D1 (from D2) | P1 | BLOCKED | dev project access | — |
| I-07 | Deployment and production Supabase configuration | D1 (from D2) | P2 | BLOCKED | S-01 (hosting) | — |
| I-08 | Profile data and auth edge cases | D1 (from D2) | P2 | REVIEW | — | #16 |
| I-09 | Run migration 003 on dev, then production | Owner | P1 | BLOCKED | approval, I-02 | — |
| D-01 | Visual review of the restored before/after slider | D1 | P1 | REVIEW | — | #16 |
| D-02 | How it works screen | D1 | P2 | REVIEW | — | #16 |
| D-03 | Profile screen presentation | D1 | P2 | REVIEW | I-08 | #16 |
| D-04 | Privacy screen | D1 | P2 | REVIEW | S-05 for final facts | #16 |
| D-05 | Explore and Sign-in visual consistency and theming | D1 | P2 | REVIEW | I-01, I-05 | #16 |
| D-06 | Accessibility audit | D1 | P2 | REVIEW | — | #16 |
| D-07 | Responsive QA (360 / 375 / 768 / 1024 / 1440 / 1920) | D1 | P2 | REVIEW | — | #16 |
| D-08 | 3D strategy | D1 | P3 | REVIEW | — | #16 |
| D-09 | Bundle optimization and code splitting | D1 | P2 | REVIEW | — | #16 |
| D-10 | Final visual QA | D1 | P3 | REVIEW | all P1/P2 | #16 |
| D-11 | `docs/DESIGN_SYSTEM.md` and media provenance record | D1 | P2 | REVIEW | — | #16 |

## Shared-file dependencies

Changing any of these needs agreement **before** the PR (see `TEAM_WORKFLOW.md`).

| Shared contract | Files | Touched by |
|---|---|---|
| Style / room / budget codes | `src/content/taxonomy.ts`, `src/content/styles.ts`, `src/content/concepts.ts`, `src/features/studio/constants.ts`, `projects` columns | S-03, I-03, I-05 |
| Navigation | `src/App.tsx`, `src/features/navigation/*`, `src/types/navigation.ts`, `src/screens/loaders.ts` | I-01, I-05, I-08, D-02, D-03, D-04, D-09 |
| Auth state | `src/features/auth/*`, `src/store/index.ts`, `AuthScreen.tsx` | I-01, I-08, D-03, D-05 |
| Project data types | `src/features/projects/projectsService.ts` (`Project`), `src/features/studio/types.ts` | I-03, D-03 |
| Supabase schema | `supabase/migrations/*` | I-02, I-03, I-09 |
| Shared UI | `src/components/**`, `src/theme/**` | D-01, D-05, D-06, D-09 |
| Dependencies | `package.json`, `package-lock.json` | S-01 (team + mentor decision) |

---

## Shared

### S-00 · Persistent context and team reorganization
Owner D1 · P0 · REVIEW · PR #15 (draft), contained unchanged in PR #16 (`44d5580`)
- [x] `PROJECT_STATE.md`, `TASKS.md`, `DECISIONS.md`, both handoffs exist (updated to the delivered state in #16).
- [x] `CLAUDE.md`, `TEAM_WORKFLOW.md`, `README.md`, PR template updated; spec unchanged.
- [x] Lint and build pass.

### S-01 · Record mentor decisions
Owner D1 · P1 · TODO
Ask the mentor and record the answer in `DECISIONS.md`: Redux scope (DEC-021); hash URLs (DEC-020);
`@mui/icons-material` (now used); Google Fonts (DEC-010); image provenance (DEC-011); hosting and
production keys (DEC-014); 3D scope (DEC-025).
- [ ] Each question has a recorded answer, date and source (meeting / email).
- [ ] No approval is recorded without such a source.

### S-02 · Branch protection and merge strategy (administrative)
Owner Admin · P0 · DONE · Configured by the admin; read back through the GitHub API on 2026-12-10.
- [x] Require a pull request before merging, 1 approval, stale approvals dismissed.
- [x] Require status check `build`; branches must be up to date.
- [x] Rules enforced for administrators; force pushes and deletions blocked.
- [x] Require conversation resolution.
- [x] Merge commits only (squash and rebase disabled at repository level).
- [ ] Not tested with a direct push to `main` (deliberately not attempted).

### S-03 · Shared style, room and budget code contract
Owner D1 · P1 · REVIEW · #16
- [x] DEC-022 records the codes: rooms `living-room`, `bedroom`, `kitchen`, `bathroom`, `home-office`,
      `dining-room`; directions `japandi`, `wabi-sabi`, `mid-century`, `scandinavian`, `industrial`,
      `mediterranean`; budgets `under-2k`, `2k-5k`, `5k-10k`, `over-10k` (nullable).
- [x] Explore's extra styles ("Warm Minimalism", "Organic Modern") dropped; Explore uses the six.
- [x] One module (`src/content/taxonomy.ts`) maps codes to labels and legacy labels to codes.

### S-04 · Decide on stale merged branches
Owner D1 + D2 · P3 · TODO
Fully merged branches remain (`docs/project-docs`, `feature/design-system`, `feature/projects`,
`feature/supabase-auth`, `fix/main-build`, and after #16 `fix/explore-image-ampersand`,
`claude/vigilant-goodall-xhnypt`). Deletion only after explicit agreement.

### S-05 · Confirm Privacy facts
Owner: project owner · P1 · TODO
- [ ] Controller name and contact address.
- [ ] Supabase project region and the website host.
- [ ] Whether fonts are self-hosted.
- [ ] Account deletion route and retention. Then remove the "To confirm" marks in `PrivacyScreen.tsx`.

## Integration (taken over from D2)

### I-01 · Remove or restrict the public connection check
Owner D1 (from D2) · P1 · REVIEW · #16
- [x] Only in `npm run dev` (`src/features/devtools/ConnectionCheckPanel.tsx`, imported behind `import.meta.env.DEV`).
- [x] No nested `<main>`; one `h1` on Sign in (browser check).
- [x] `docs/SUPABASE_SETUP.md` §4 updated.
- [x] Not in the production bundle (searched `dist/`; browser check on the production build).

### I-02 · Two-account RLS check on real Supabase
Owner D1 (from D2) · P1 · IN PROGRESS
- [x] Policy-level check on local PostgreSQL 16 with Supabase stand-ins (`supabase/tests/local/`), all expectations met.
- [x] Database-level check on the dev project `visionary-dev` (2026-12-11): all refusals as expected (`PROJECT_STATE.md`).
- [ ] Every box in `docs/SUPABASE_SETUP.md` §5 checked on the **dev Supabase project**, database and Storage.
- [ ] Date and result recorded in `PROJECT_STATE.md` and the integration handoff (no keys or emails).

### I-03 · Stable codes instead of display names
Owner D1 (from D2) · P1 · REVIEW · #16
- [x] Studio saves codes; list, sheet, edit dialog and Account show labels from codes.
- [x] Migration `003_stable_codes.sql` maps labels to codes, keeps unknown values, adds `NOT VALID`
      check constraints; tested locally; **not executed** on Supabase (I-09).
- [x] Old drafts with labels are converted when restored.
- [ ] Two-account check re-run after 003 is applied (I-02, I-09).

### I-04 · Review and land the Explore `&` fix
Owner D1 (from D2) · P1 · REVIEW · #16
- [x] Diff reviewed; branch `fix/explore-image-ampersand` (Berkay Emin) merged (`6beeb26`).
- [x] Placeholders later replaced by WebP renders and drawn studies; titles with `&` render (browser check).

### I-05 · Unify the Explore catalog with the shared style data
Owner D1 (from D2) · P2 · REVIEW · #16
- [x] Filters use the shared codes and labels (same as Studio and Home).
- [x] Renders use `public/media/interiors/*.webp`; other rooms use drawn studies; image errors fall back.
- [x] "Start a project" uses App navigation and carries direction and room.
- [x] Empty, loading and error states accessible.

### I-06 · End-to-end check against real Supabase
Owner D1 (from D2) · P1 · BLOCKED (dev project access)
- [x] Same journey passed against a mocked Supabase API (74/74, `FINAL_DELIVERY.md` §9).
- [ ] Magic link sign-in and sign-out on `localhost:5173` with real email.
- [ ] Studio save with and without a photo; row and object path `<user_id>/<project_id>/…` present.
- [ ] Projects list, sheet, edit, delete (row and photo removed); signed URL expires.

### I-07 · Deployment and production Supabase configuration
Owner D1 (from D2) · P2 · BLOCKED (hosting and key ownership: S-01, DEC-014)
- [x] Static build verified; deployment steps written (`FINAL_DELIVERY.md` §13).
- [ ] Separate production Supabase project, migrations applied after review.
- [ ] Site URL and redirect URLs set; only the two public `VITE_*` values in hosting env.

### I-08 · Profile data and auth edge cases
Owner D1 (from D2) · P2 · REVIEW · #16
- [x] Account screen reads the existing auth state; no new Supabase surface.
- [x] Expired session, expired or used links, network failure at start-up and signed-out save have clear messages.

### I-09 · Run migration 003
Owner: project owner · P1 · BLOCKED (needs explicit approval and a dev project)
- [ ] Pre-check on dev; run 003; validate constraints; two-account check; then production.

## Design (D1)

### D-01 · Visual review of the restored slider
Owner D1 · P1 · REVIEW · #16
- [x] Home, Explore and How it works sliders at 360 / 768 / 1440 px, with and without reduced motion.
- [x] Mouse drag, keyboard (arrows, Home/End) and touch (tap, drag) work.

### D-02 · How it works screen
Owner D1 · P2 · REVIEW · #16
- [x] Five chapters with drawings, the comparison, the 3D model and a real-vs-demo panel; reduced motion respected.
- [x] No claim that demo images come from the user's photo.

### D-03 · Profile presentation
Owner D1 · P2 · REVIEW · #16
- [x] Identity, session, project count, sign-out; loading, error, signed-out and demo states.

### D-04 · Privacy screen
Owner D1 · P2 · REVIEW · #16 · final facts depend on S-05
- [x] Account email, private photos, project data, Supabase, browser storage keys, Google Fonts,
      deletion, demo images, conditional AI. No invented legal guarantees.

### D-05 · Explore and Sign-in visual consistency
Owner D1 · P2 · REVIEW · #16
- [x] Theme tokens only; sheet headers; one `h1` and one `main` per screen; alerts in the drawing-set style.

### D-06 · Accessibility audit
Owner D1 · P2 · REVIEW · #16
- [x] Keyboard path and visible focus on every screen (focus ring restored on MUI buttons).
- [x] Skip link, landmarks, one `h1`, labelled images and buttons, no heading skips.
- [x] Reduced motion everywhere; 44 px touch targets.
- [ ] Screen-reader pass (NVDA / VoiceOver) — not done.

### D-07 · Responsive QA
Owner D1 · P2 · REVIEW · #16
- [x] No horizontal overflow at 360 / 375 / 768 / 1024 / 1440 / 1920 px on all nine screens.

### D-08 · 3D strategy
Owner D1 · P3 · REVIEW · #16
- [x] Decision DEC-025: lazy React Three Fiber model of the sample room with the drawing as fallback;
      packages were already installed, `package.json` unchanged.

### D-09 · Bundle optimization and code splitting
Owner D1 · P2 · REVIEW · #16
- [x] Screens other than Home with `React.lazy`; Supabase SDK and 3D on demand; measured before/after.
- [x] Remaining Vite warning explained (lazy 3D chunk). No new dependency.

### D-10 · Final visual QA
Owner D1 · P3 · REVIEW · #16 — screenshots reviewed at 360 / 768 / 1440 px; human review in the PR.

### D-11 · Design system doc and media provenance
Owner D1 · P2 · REVIEW · #16
- [x] `docs/DESIGN_SYSTEM.md` points to the code.
- [x] Provenance table in `docs/FINAL_DELIVERY.md` §16, marked "reported, not formally verified".
