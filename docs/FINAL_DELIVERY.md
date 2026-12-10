# VISIONARY — final delivery

Delivery record for the internship deadline (11 December 2026). It describes what the
application does, how it is built and configured, what was tested and **how** (real
Supabase, local database, mocked browser tests, static checks), and what is still open.

Pull request: **#16** (`claude/funny-heisenberg-470aep` → `main`). Specification:
[`VISIONARY_PROJECT_DOCUMENTATION_v4.md`](VISIONARY_PROJECT_DOCUMENTATION_v4.md) (unchanged).

## 1. Product overview

VISIONARY is a digital interior studio. A visitor explores six interior directions
(Japandi, Wabi-sabi, Mid-century, Scandinavian, Industrial, Mediterranean), compares an empty
sample room with a finished concept, and creates a private project for their own room in the
Studio: room details, a direction, an optional budget and an optional photo. Signed-in users keep
their projects in **My projects**, open a project sheet, edit it or delete it with its photo.

The art direction is an architectural **drawing set** (DEC-013): Archivo and IBM Plex Mono, a
paper-and-ink palette, sheet headers with drawing numbers, dimension lines, revision marks,
drawn room studies and an interactive lens on the home page.

**What is real and what is a demonstration.** Accounts, projects and private photos are real
(Supabase Auth, Postgres and private Storage). The concept images are **pre-made
demonstrations** of one sample room; no image is generated from the user's photo, and the app
says so wherever a concept appears. Real AI generation is conditional on mentor approval and a
secure server-side integration (DEC-012) and is **not** part of this delivery.

## 2. Status at a glance

| Area | State | How it was checked |
|---|---|---|
| All 8 screens implemented, no placeholders | ✅ | Browser (Playwright) at 6 widths |
| Navigation with Back/Forward and deep links | ✅ | Mocked end-to-end journey |
| Magic-link auth, session restore, expiry, sign-out | ✅ code · ❓ real email | Mocked journey; **not** with real Supabase |
| Studio save (row + private photo), retries, drafts | ✅ code · ❓ real Supabase | Mocked journey |
| My projects CRUD, signed photo URLs | ✅ code · ❓ real Supabase | Mocked journey |
| Row level security, Storage isolation | ✅ policies · ❓ real Supabase | Local PostgreSQL run; two-account check on Supabase still to do |
| Migration 003 (stable codes) | ✅ prepared · ⛔ not executed on any Supabase project | Local PostgreSQL run |
| Responsive 360–1920 px | ✅ | 54 screen × width combinations |
| Accessibility | ✅ automated checks · ❓ screen reader | Structure, focus, reduced motion, slider input |
| 3D model | ✅ | WebGL, no-WebGL, context loss, reduced motion, touch |
| Lint, type check, build | ✅ | `npm ci`, `npm run lint`, `npm run build` |

## 3. Completed functionality

**Home** — preloader, cinematic drawing hero with revision selection, interactive lens,
full-sheet dialog with drawing layers, accessible before/after comparison, transformation scene,
styles index (each direction opens Explore filtered to it), motion toggle, header and footer.

**Explore** (`#/explore`) — one catalogue built on `src/content/styles.ts`: 12 concepts (six WebP
renders of the sample room, six drawn studies generated in the browser from each palette);
search, direction and room filters with counts, an empty state, image fallbacks, a concept sheet
(full screen on phones), a before/after comparison for every direction, and "Start a project"
that carries the direction (and room) into the Studio.

**Studio** (`#/studio`) — Formik wizard with built-in `validate`: S-01 details (name, room),
S-02 direction and optional budget with notes, S-03 optional photo (JPEG/PNG/WebP, ≤ 10 MB,
decodable, ≥ 480 px short side, preview), S-04 review with an explicit photo confirmation.
The draft (and the photo, in IndexedDB) survives reloads and the magic-link round trip. Saving
is idempotent: one project id per draft, so a retry after a network failure never creates a
second row or photo. Signed-out visitors are asked to sign in and return to the review step.

**Sign in** (`#/sign-in`) — magic link with validation, sent / resend (60 s cooldown), link
errors (expired, already used) explained, return to the screen that asked for sign-in. One `h1`,
one `main`; the Supabase connection panel exists only in `npm run dev`.

**My projects** (`#/projects`) and **project sheet** (`#/projects/<id>`) — register of the
user's projects, sheet with private photo (10-minute signed URL, refreshed on expiry), edit
dialog (all fields; legacy values must be replaced by a known code), delete with confirmation
(photo first, then the row; a failure is reported and nothing is silently lost).

**Account** (`#/profile`) — email, shortened account id, member since, last sign-in, session
renewal, number of projects (links to My projects), sign-out, and a note on what cannot be changed
here yet. Loading, error, signed-out and demo states.

**How it works** (`#/how-it-works`) — five illustrated chapters (discover, prepare a photo,
Studio, explore concepts, manage projects), a before/after comparison, the 3D model of the
sample room, and a "real vs demonstration" panel.

**Privacy** (`#/privacy`) — ten clauses on account data, photos, project data, Supabase, private
Storage, browser storage (every key listed), Google Fonts, deletion, demonstration images and
conditional AI. Items the owner must still confirm are marked **To confirm** (see §15).

## 4. Architecture

```
Browser (static SPA: React + MUI)                       Supabase (managed)
┌───────────────────────────────────────────┐           ┌─────────────────────────────┐
│ main.tsx → Redux store (navigation, auth)  │  HTTPS   │ Auth: email magic link       │
│ App.tsx: header, lazy screens, footer      │ ───────▶ │ Postgres: public.projects    │
│ features/navigation: hash URL ⇄ Redux      │          │   + RLS (own rows only)      │
│ features/auth: listener, service, slice    │          │ Storage: room-uploads        │
│ features/studio | projects | room3d        │          │   (private, own folder only) │
│ lib/supabase.ts: SDK loaded on demand      │          └─────────────────────────────┘
└───────────────────────────────────────────┘
```

- **No own backend** (DEC-002). The browser uses `@supabase/supabase-js` with the publishable
  key; row level security is the protection. The SDK is a separate chunk loaded after the first
  render when Supabase is configured; without configuration the site runs in demo mode.
- **Navigation** (DEC-020): the Redux `navigation` slice is the source of truth; `history.ts`
  mirrors it to hash URLs with the native History API (no routing library), so Back, Forward,
  reload and deep links work. Supabase's `#access_token` / `#error` fragments are left alone.
- **State**: Redux holds only navigation and auth (DEC-021); everything else is local state.
- **Data contract** (DEC-022): rooms, directions and budgets are stored as stable codes
  (`src/content/taxonomy.ts`); display labels live in one place and legacy labels are mapped.
- **Studio save** (DEC-024): client-generated project id → upload `<user_id>/<project_id>/<key>.<ext>`
  (409 "already exists" counts as done) → insert row (duplicate id resolved by a read) → clear draft.
- **Code splitting**: every screen except Home is `React.lazy` with prefetch on hover/focus;
  three.js and React Three Fiber are a separate chunk loaded only near the 3D section (DEC-025).

## 5. Technology stack

React 19.3 · TypeScript 7.0 (strict) · Vite 8.3 · Material UI 9.5 (Emotion as its peer) ·
Formik 2.4 (built-in `validate`) · Redux Toolkit 2.15 / React Redux 9.3 · `@supabase/supabase-js` 2.119 ·
three 0.187 + `@react-three/fiber` 9.8 (3D only) · `@mui/icons-material` 9.6 · oxlint 1.90.
Animations use CSS, the Web Animations API and `requestAnimationFrame` (`src/motion/`).
**No dependency was added or changed** in this delivery (`package.json` and the lockfile are
identical to `main`).

## 6. Setup (local)

```bash
npm ci
cp .env.example .env.local      # PowerShell: Copy-Item .env.example .env.local
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (Dashboard → Project Settings → API)
npm run dev                     # http://localhost:5173
npm run lint && npm run build   # what CI runs
npm run preview                 # serve dist/ on http://localhost:4173
```

Without `.env.local` the site runs in **demo mode**: Home, Explore, How it works, Privacy and the
Studio form work; saving, sign-in and My projects explain that accounts are not available.

## 7. Supabase configuration

Full steps: [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md). In short:

1. **Environment**: only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public by
   design). Never a `service_role` key, database password or AI key in `VITE_*` or in the repo.
2. **Migrations**: run `001`, `002`, then `003` in the SQL editor (see §8).
3. **Auth → URL configuration**: Site URL = the production URL; Redirect URLs =
   `http://localhost:5173`, `http://localhost:4173` and the production URL (with its path if the
   site is served from a sub-path). The link returns to `origin + path` of the page that asked.
4. **Email**: Supabase's built-in sender is rate-limited (a few emails per hour); for the
   presentation, sign in once in advance or configure SMTP.

## 8. Database setup and migrations

| File | What it does | Re-runnable |
|---|---|---|
| `001_projects.sql` | `public.projects`, index, `updated_at` trigger, RLS with four own-rows policies | No (first run only) |
| `002_storage.sql` | private `room-uploads` bucket (10 MB, JPEG/PNG/WebP) and own-folder policies | Yes |
| `003_stable_codes.sql` | converts saved labels to codes, adds `NOT VALID` check constraints | Yes |

**Migration 003 — exact procedure** (development project first, then production):

1. Run the **pre-check** `SELECT` at the top of the file on its own and keep the result. It lists
   rows whose values are not recognised. Expected on a project used only through the app: none.
2. Run the whole file. It converts known labels (e.g. "Living room" → `living-room`,
   "€2,000 – €5,000" → `2k-5k`) inside one transaction with the `updated_at` trigger paused,
   and adds the three constraints as `NOT VALID` (existing rows are not re-checked; unknown
   values are kept exactly as they were, never deleted or guessed).
3. If the pre-check was empty, run the three `VALIDATE CONSTRAINT` statements at the end.
   Otherwise let the owners fix those rows (the edit dialog asks them to pick a known value), then validate.
4. Re-run the two-account check (`SUPABASE_SETUP.md` §5).

The app reads labels **and** codes, so it works before and after 003. **003 has not been run on
any Supabase project** (no access and no approval in this session).

## 9. Testing evidence

| Kind | What | Result |
|---|---|---|
| **Real Supabase** | — | **Not performed.** No Supabase credentials or project access were available in this session. Nothing in this document claims a real Supabase test. |
| **Local PostgreSQL 16** (plain Postgres with stand-ins for `auth.uid()` and `storage.*`; scripts in `supabase/tests/local/`) | Migrations 001–003; user A vs B: select/update/delete/insert on `projects`; list, upload and delete in Storage; anonymous access; 003 conversion, preserved unknown value, unchanged `updated_at`, constraints on new and edited rows, `VALIDATE` | All expectations met (2026-12-10). Six expected refusals: four RLS violations, two check violations. |
| **Mocked browser journey** (Playwright, Chromium; Supabase Auth/PostgREST/Storage replaced by an in-test mock at the network layer; mock-configured production build) | Home → Explore (filter carried from Home, search, empty state, images, slider by keyboard and mouse, dialog focus) → Studio (prefill, validation, file type, preview, review, signed-out prompt) → Sign in (one h1/main, no diagnostics, validation, cooldown, redirect URL) → magic link (token removed from URL, draft and photo restored) → save with a simulated network failure and retry (exactly one row, one object, codes stored, path `<user>/<project>/…`) → details (signed photo) → edit → Back/Forward → delete (partial failure reported, then complete) → Account → sign out; plus a network-failure state, an unknown project id, an expired link, and the console | **74 / 74 checks passed** (re-run on 2026-12-10 after the fixes below). An earlier report said 75 / 75: one of those "checks" could not fail and was removed. |
| **Browser — responsive and structure** | 9 screens × 360, 375, 768, 1024, 1440, 1920 px (signed in, long title and email): horizontal overflow, `h1` count, `main` count, images without `alt`, unnamed buttons, skipped heading levels, touch targets < 44 px (≤ 768 px) | **54 / 54 clean** |
| **Browser — keyboard** | Tab through Home, Explore, How it works, Studio, Sign in, Privacy (233 focus stops) | Every button shows the focus ring; text fields show MUI's focused border and label. Before the fix in this PR, 86 of 90 stops had **no** visible focus. |
| **Browser — reduced motion** | OS setting and the site's Motion toggle, 6 screens | No content left hidden, no looping animations |
| **Browser — before/after slider** | Mouse drag, keyboard (arrows, Home/End), touch tap and touch drag | All work |
| **Browser — 3D** | WebGL (SwiftShader), WebGL disabled, context loss, reduced motion, touch swipe, idle rendering, chunk loading | Chunk loads only near the section; 0 draw calls when still; fallbacks show the drawing with a note |
| **Static** | `npm ci`, `npm run lint` (0 warnings), `tsc -b`, `npm run build`; production bundle searched for the dev panel and secrets; `.gitignore` covers `.env*` except `.env.example` | Pass |
| **Static — colour contrast** (WCAG formula on the theme tokens) | Text colours against their backgrounds; every use of plain `copper` as text | `ink` 15.4 : 1, `inkSoft` 7.4, `copperDeep` 5.1 on `canvas`; `copper` text only on `ink` (4.9). Not measured: the large heading over the dark transformation image (depends on the photo) |
| **Reproducing these** | The browser scripts are in `qa/browser/` (Playwright from the machine, not a project dependency); manual equivalents are in its README | — |
| **Not tested** | Real email delivery; real Supabase; Safari, Firefox and real phones; screen readers (NVDA, VoiceOver); Lighthouse (not installed, and no dependency may be added) | — |

## 10. Security verification

- **RLS**: `projects` has RLS on with select/insert/update/delete limited to `auth.uid() = user_id`;
  `user_id` defaults to `auth.uid()` and the app never sends it. Verified at policy level locally (§9).
- **Storage**: bucket `room-uploads` is private; upload/read/delete only in `<auth.uid()>/…`; no
  update policy. Photos are shown with 10-minute signed URLs, never public URLs.
- **Failed writes**: a failed upload or insert keeps the draft and photo; retry is idempotent.
  A failed photo delete stops the project delete; a deleted photo with a failed row delete clears
  `photo_path` so the row never points at a missing file.
- **Secrets**: only the two public `VITE_*` values exist. The production bundle contains no
  `service_role` key, password or AI key, and no connection diagnostics (searched `dist/`; the only
  `sb_secret_` text is supabase-js's own key-prefix check). `.env.local` and `.env` are ignored;
  only `.env.example` is tracked. The repository is **public**: never commit anything else.
- **Diagnostics**: the connection panel is imported only when `import.meta.env.DEV` is true and is
  absent from `dist/`.
- **Branch protection on `main`** (read through the GitHub API, not changed): pull request with
  1 approval, stale approvals dismissed, required status check `build`, branches must be up to date,
  conversation resolution required, rules enforced for administrators, force pushes and deletions
  blocked; repository allows merge commits only. Not tested by pushing to `main` (deliberately).
- **Still required**: the two-account check on real Supabase (`SUPABASE_SETUP.md` §5).

## 11. Performance

Measured from `npm run build` output (raw / gzip). Not Lighthouse scores.

| | `main` before (a4320b9) | This delivery |
|---|---|---|
| JavaScript on first load | 1 chunk, **675.19 kB / 208.25 kB** | **524.3 kB / 172.9 kB** (entry 329.9 / 102.2 + 11 preloaded chunks) |
| Supabase SDK | in the main chunk | 216.0 / 55.7 kB, loaded after first render, never in demo mode |
| Other screens | in the main chunk | 4–36 kB each, on demand (Studio 36.1, Explore 15.6, Details 17.5) |
| 3D (three.js + R3F) | not used | 928.4 / 246.7 kB, only near the 3D section with WebGL |

Vite still prints its 500 kB warning, for the lazy 3D chunk only. Images are WebP in 800 and
1600 px variants with `srcset` and lazy loading below the fold. The 3D canvas renders on demand
(no work while still). The site's motion engine (`src/motion/engine.ts`) keeps one
`requestAnimationFrame` loop running while effects are subscribed; that is the existing design.

## 12. Known limitations

- Real Supabase, real email and the two-account check are not verified (§9).
- Concepts are pre-made demonstrations for one sample room; nothing is generated from the user's photo.
- Google Fonts are loaded from Google (DEC-010), disclosed on the Privacy screen; self-hosting is optional.
- Image licence is reported, not formally verified (§16, DEC-011).
- Console shows one warning from the libraries when the 3D model loads: `THREE.Clock … deprecated`
  (React Three Fiber 9.8 with three 0.187); fixing it needs a dependency change.
- The Account screen cannot change the email or delete the whole account (stated on the screen;
  deleting an account needs a server-side function with the service role, which is out of scope).
- Some commit subjects on this branch cite task IDs that do not match `TASKS.md`; §18 has the correct mapping.
- Minor, found in the final review and left as they are:
  - The Studio draft belongs to the device, not to the account. After signing out, the next person on that browser sees the previous draft.
  - When a sign-in link fails verification on the server, its tokens stay in the address bar. The visitor sees the Sign-in form, but not the "expired" message.
  - "Sign in" in the "session ended" notice returns to the Sign-in screen, not to My projects.
- Fixed in the final review:
  - Studio crashed on non-HTTPS LAN addresses, because `crypto.randomUUID` needs a secure context. It now falls back to `getRandomValues`.
  - Save could create a second project if the duplicate-id re-check itself failed on the network. It now keeps the same id and asks for a retry.

## 13. Deployment

The app is a static site: `npm run build` → `dist/` (`index.html`, `assets/`, `media/`, `favicon.svg`).
Any static host works (no server code). Hash URLs mean no rewrite rules are needed.

1. Decide the host and who owns the production Supabase project (DEC-014, pending).
2. Create a **separate** production Supabase project; run `001`, `002`, `003` (§8).
3. In the host, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the build, then
   build with `npm ci && npm run build` and publish `dist/`.
   For a sub-path (e.g. `https://user.github.io/visionary-project/`) build with
   `npx vite build --base=/visionary-project/`; media paths already use `BASE_URL`.
4. Supabase → Authentication → URL configuration: Site URL and Redirect URL = the production URL.
5. Smoke test: sign in, save a project with a photo, open, edit, delete; then the two-account check.

No public deployment was made from this session.

## 14. Presentation walkthrough (about 8 minutes)

Before: `npm run build && npm run preview` (or the hosted URL) with Supabase configured; sign in
once with the demo account so the email limit is not hit live; have a room photo (JPEG, under 10 MB).

1. **Home** — let the preloader and drawing hero play. Pick a revision, move the lens over the
   drawing, open **Full sheet** and toggle a layer. Scroll to the comparison and drag the line;
   mention it also works with arrow keys. Show the Motion toggle (reduced motion is respected).
2. **Styles index → Mediterranean** — Explore opens filtered to it. Search "oak", clear it,
   filter a room, open a concept sheet; point at the "demonstration" label.
3. **Start a project** from the sheet — the Studio opens with the direction preselected. Fill
   S-01, choose a budget, add the photo (show the type/size rules), review.
4. **Save** — signed out, the Studio asks for sign-in; use the email link; you return to the
   review step with the draft and photo intact; confirm and save.
5. **My projects → the project** — private photo via a signed link; **Edit** the title; browser
   **Back** and **Forward**; **Delete** with confirmation.
6. **Account** — email, session expiry, project count; **Sign out**.
7. **How it works** — scroll the five chapters; in "The room, in layers" switch a layer off,
   change the direction, choose **Plan** and **Elevation**, turn the model, toggle **Exploded**.
8. **Privacy** — the browser-storage list and the "To confirm" items; close on the dark
   "real vs demonstration" panel.

Fallback without Supabase: the same path in demo mode; at step 4 the Studio explains that
accounts are not available in this preview.

## 15. Remaining manual actions

- [ ] **Review and merge PR #16** (one approval, green `build`; merge commit). PR #15 is contained in it.
- [ ] **Run the two-account check** on the development Supabase project (`SUPABASE_SETUP.md` §5) and record the date in `PROJECT_STATE.md`.
- [ ] **Run migration 003** on development, then production, following §8 (needs explicit approval).
- [ ] **Add Redirect URLs** (`localhost:5173`, `localhost:4173`, production) in Supabase Auth.
- [ ] **Decide hosting and production key ownership** (DEC-014), then deploy (§13).
- [ ] **Confirm the Privacy "To confirm" items**: data controller and contact address; Supabase region and website host; whether to self-host the fonts; account deletion and data retention.
- [ ] **Mentor questions** (S-01): Redux scope (DEC-021), hash URLs (DEC-020), Google Fonts (DEC-010), image provenance (DEC-011), 3D scope (DEC-025).
- [ ] **Image provenance**: confirm the generation tool's terms allow this use, or replace the images.
- [ ] Optional: screen-reader pass (NVDA/VoiceOver), Safari/Firefox and real phones; self-host fonts.

## 16. Image provenance

| Files | Content | Origin | Licence status |
|---|---|---|---|
| `public/media/interiors/before-{800,1600}.webp` | Empty sample room | Generated by D1 with ChatGPT (reported); added in `4261cba` (2026-11-20) | Reported, **not formally verified** |
| `…/japandi`, `wabi-sabi`, `mid-century`, `mediterranean` `-{800,1600}.webp` | Concepts, same camera | Same as above (`4261cba`) | Reported, not verified |
| `…/scandinavian`, `industrial` `-{800,1600}.webp` | Concepts, same camera | Same as above (`70b76bd`) | Reported, not verified |
| Drawn studies, drawings, 3D model | SVG and three.js geometry | Generated in the browser from code and palette data in this repository | Project code |

All files are 1536 × 1024 (1600 variant) and 800 px wide WebP. They are always labelled as
demonstrations and are never presented as a transformation of the user's photo.

## 17. Relationship to PR #15 and other branches

- **PR #15** (S-00, draft, `claude/vigilant-goodall-xhnypt`, head `7f8af3d`) added the context
  documents. It is merged unchanged into this branch (`44d5580`); this PR then updates those
  documents to the delivered state. Merging #16 brings #15's commits into `main`; GitHub then
  normally shows #15 as merged. If not, close #15 as superseded. Merging #15 first also works.
- **`fix/explore-image-ampersand`** (Berkay Emin, `66819e2`) is merged here (`6beeb26`); the
  placeholders it fixed were later replaced by WebP renders and drawn studies.
- No branch was deleted; stale branches remain for the team to decide (S-04).

## 18. Commits in this delivery

| Commit | Content | Tasks |
|---|---|---|
| `44d5580` | Merge PR #15 context docs | S-00 |
| `6beeb26` | Merge the `&` fix branch | I-04 |
| `17f3247` | Stable codes, `taxonomy.ts`, migration 003 | S-03, I-03 |
| `91f508f` | Hash history, lazy screens and Supabase client, auth flow, Sign-in screen, dev-only diagnostics | I-01, I-08, D-05, D-09, DEC-020 |
| `f6a52ad` | Studio wizard: codes, photo draft, idempotent save | I-03, I-06 (code) |
| `30eb76c` | Explore: one catalogue, WebP concepts, drawn studies, search, filters | I-04, I-05, D-05 |
| `946232c` | Projects: labels from codes, full edit, safer delete, photo refresh | I-03, I-06 (code) |
| `0ed2d1d` | Profile, Privacy, How it works | D-02, D-03, D-04, I-08 |
| `bde440c` | Theme alerts in the drawing-set style | D-05 |
| `a728700` | Keyboard focus ring on MUI buttons | D-06 |
| `f3cb0c5` | 3D exploded room model | D-08 |
| `8513643` | Local PostgreSQL rehearsal of the policies and migration 003 | I-02 (rehearsal only), I-03 |
| `2103d2d` | Supabase setup: migration 003, redirect URLs, extended two-account check | I-01, I-03, I-07 |
| `966482a` | State, tasks, decisions, workflow, handoffs, `CLAUDE.md` | S-00 |
| `eb9ef13` | This report, design system, README | D-10, D-11 |

A last docs commit fills in this table; PR #16 lists every commit.
