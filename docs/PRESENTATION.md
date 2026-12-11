# Presentation checklist (11 December 2026)

Short and practical. Background: `FINAL_DELIVERY.md`. Supabase details: `SUPABASE_SETUP.md`.
Nothing here needs the `service_role` key or the database password. Never paste either anywhere.

## A. Run the app from the PR branch (before it is merged)

```bash
git clone https://github.com/MaxStatsITSolutions/visionary-project.git   # or: git fetch origin
cd visionary-project
git fetch origin claude/funny-heisenberg-470aep
git checkout claude/funny-heisenberg-470aep
npm ci
```

- **With Supabase:** create `.env.local` (§B5), then `npm run build && npm run preview` and open
  `http://localhost:4173`. The values are baked in at build time: **rebuild after editing `.env.local`.**
- **Demo mode:** no `.env.local` (rename it if it exists), then `npm run build && npm run preview`.
- `npm run dev` (`http://localhost:5173`) also works and adds the developer connection check on Sign in.
- Present from **localhost** in a desktop browser. Do not use a LAN address on a phone: the
  sign-in link would point to an address that is not in the redirect list.

## B. Connect the existing development Supabase project

Supabase changes some menu names from time to time. If a label differs, look for the same word nearby.

1. **Project URL**
   - Supabase Dashboard → your **development** project → **Connect** (top bar), or
     Project Settings → **Data API**.
   - Copy the URL `https://<project-ref>.supabase.co`.
2. **Publishable key**
   - Project Settings → **API Keys**. Copy the **publishable** key (`sb_publishable_…`).
   - If the project only shows legacy keys, use the **anon** key. It is public by design.
   - **Do not** copy the `secret` / `service_role` key.
3. **Are migrations 001 and 002 already applied?** Open SQL Editor → New query and run this read-only check:

   ```sql
   select to_regclass('public.projects') is not null                         as has_projects_table,
          (select relrowsecurity from pg_class where oid = to_regclass('public.projects')) as rls_on,
          (select count(*) from pg_policies where schemaname = 'public' and tablename = 'projects') as project_policies,
          (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
             and policyname in ('users_upload_own_folder','users_read_own_folder','users_remove_own_folder')) as storage_policies,
          (select count(*) from pg_constraint where conrelid = to_regclass('public.projects')
             and conname like 'projects_%_code') as constraints_from_003;
   select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'room-uploads';
   ```

   **Expected after 001 + 002:**
   - `has_projects_table = true`, `rls_on = true`, `project_policies = 4`, `storage_policies = 3`.
   - The bucket row shows `public = false`, `file_size_limit = 10485760`, and `{image/jpeg,image/png,image/webp}`.
   - `constraints_from_003 = 0` means 003 has not run; `3` means it has.

   What to do if the results differ:
   - **No table:** 001 has not run. Run `001_projects.sql`, then `002_storage.sql`.
   - **Table present but bucket or storage policies differ:** run `002_storage.sql`. It is safe to run again.
   - Running a migration changes the database. Do it only with the team's approval, on development.
4. **Migration 003: pre-check only.**
   - The app works **without** 003: it reads both old labels and codes. For the presentation you can skip it.
   - To check what 003 would leave unconverted, copy the commented `select … from public.projects where …` block
     at the top of `supabase/migrations/003_stable_codes.sql` into a new query. Remove the leading `-- `
     from each line and run it. It only reads.
   - No rows means 003 would convert everything.
   - Run the whole file only after approval (`SUPABASE_SETUP.md` §2).
5. **Environment variables**
   - In the project folder, copy `.env.example` to `.env.local`.
   - Set exactly these two lines:

     ```dotenv
     VITE_SUPABASE_URL=https://<project-ref>.supabase.co
     VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
     ```

   - `.env.local` is git-ignored. Rebuild afterwards (§A).
6. **Redirect URLs**: Authentication → **URL Configuration**.
   - Add `http://localhost:4173` and `http://localhost:5173` to **Redirect URLs**.
   - The Site URL can stay as it is.
   - The email link returns to the exact address you signed in from.
7. **Private bucket**:
   - Storage → `room-uploads` must **not** be marked Public.
   - After a test save there is a folder `<user_id>/<project_id>/` with one photo.
   - Opening the photo's public URL must fail. The app shows it only through a signed URL
     (`…/object/sign/…`, valid 10 minutes).
8. **Email limit:**
   - Supabase's built-in sender allows only a few emails per hour.
   - Sign in on the demo laptop **before** the presentation. The session stays in the browser.
   - Have a second email ready for the two-account check.

### Real end-to-end journey (do it once tonight and note the date in `PROJECT_STATE.md`)

1. Studio: name, room, direction, budget, a JPEG under 10 MB, review.
2. Sign in to save: the email link brings you back to the review step with the photo. Tick the confirmation and save.
3. Check the result:
   - In Table Editor → `projects` there is one row with codes (`kitchen`, `japandi`, …) and a `photo_path`.
   - In Storage there is one file under `<your user id>/<project id>/`.
4. My projects → open the project: the photo loads. Edit the title: the row changes.
5. Delete: the row and the photo are gone.
6. Account → Sign out.

### Two-account RLS and Storage isolation

Follow `SUPABASE_SETUP.md` §5 exactly. In short:

1. A creates a project with a photo.
2. B, in a private window, sees an empty My projects.
3. In SQL Editor with the role set to **authenticated, impersonating B**:
   - B's `select`, `update` and `delete` on A's project return 0 rows.
   - Listing A's folder returns nothing.
   - Inserting into A's rows or A's folder is refused by row-level security.
4. As **anon**: `select count(*) from public.projects` returns 0.

Record the result honestly, including any failure.

## C. Honest demo without Supabase

- Build without `.env.local`. The app then runs in **demo mode** (`src/features/demo/`):
  - Sign in takes any email and signs in at once. No email is sent and no real account is created.
  - Studio saves, My projects, open, edit, delete and Account all work.
  - Projects are kept in this browser's localStorage and photos in its IndexedDB. Nothing leaves the device.
  - A second email address is a separate demo account and does not see the first one's projects.
- Every account screen shows a *"Demo mode: Supabase is not connected…"* notice. Leave it visible.
- Say it plainly: *"This is demo mode, in the browser only. With Supabase connected, the same screens use the real
  database, and Row Level Security enforces the separation you just saw."*
- Then show `supabase/migrations/001_projects.sql` (four own-row policies) and `002_storage.sql` (own folder only).
- Demo mode is not a security boundary. Do not present it as real authentication or as the RLS check (§5 of `SUPABASE_SETUP.md`).
- As soon as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set (and the app rebuilt), demo mode is off.

## D. Five-minute walkthrough

| Time | Screen | Do and say |
|---|---|---|
| 0:00 | Home | Let the drawing hero play. Pick a revision, move the lens, open **Full sheet** and toggle a layer. "The whole site is drawn as an architect's sheet set." |
| 1:00 | Home → Explore | Drag the before/after line; mention the arrow keys. Click a style in the index: Explore opens filtered. Search "oak", clear it, open a concept. Point at the **Demonstration** label. |
| 2:00 | Studio | **Start a project**: the direction is preselected. Name, room, budget, photo (type and size rules). Review. |
| 2:45 | Save | Signed in beforehand: tick the confirmation and **Save**. Open the project: private photo through a signed link. Edit the title. Press browser **Back**, then **Forward**. |
| 3:45 | How it works | Scroll to "The room, in layers": switch a layer off, change the direction, choose **Plan**, toggle **Exploded**. |
| 4:30 | Privacy / Account | The real-vs-demonstration panel and the "To confirm" items. **Sign out**. |

Delete the demo project afterwards, or show deletion as part of the edit step if time allows.

## E. What is most worth showing

- The cinematic drawing hero, with the revision cloud and the interactive lens.
- The full-sheet dialog with drawing layers you can switch on and off.
- The accessible before/after comparison: mouse, touch and keyboard.
- The transformation scene, where the same window opens onto six rooms.
- The interactive exploded 3D model:
  - three.js, rendered only on demand
  - plan and elevation presets
  - colours that follow the chosen direction
  - falls back to the drawing without WebGL or with reduced motion
- The Motion toggle: the whole site respects reduced motion.

## F. Technologies and why

| Technology | Why |
|---|---|
| React + TypeScript (strict) + Vite | The mentor's stack. Typed components and a fast static build. |
| Material UI (one theme) | Accessible components, restyled into the drawing-set look through one theme. |
| Formik with built-in `validate` | Required. Each Studio step validates only its own fields. |
| Redux Toolkit | Shared state only: navigation (kept in step with hash URLs, DEC-020) and auth (DEC-021). Everything else is local state. |
| Supabase Auth, Postgres, Storage | Real accounts, database and private files with **no own backend**. Row-level security protects the data, not the UI. |
| Three.js / React Three Fiber | The allowed 3D exception. Lazy chunk, outside the first load. |
| CSS, Web Animations API, `requestAnimationFrame` | All motion, with no animation library; reduced motion is respected. |

## G. Demonstration images versus AI

- The six concept images are **pre-made renders of one sample room**, generated with ChatGPT by D1 (licence reported, not formally verified).
- They are labelled as demonstrations everywhere.
- **Nothing is generated from the user's photo.** The uploaded photo is stored privately with the project, for the designer and for future work.
- Real AI generation needs mentor approval (DEC-012) and a server-side proxy that holds the provider key. A browser app must never contain that key. It is not built.

## H. Likely questions

- **"Where is the backend?"**
  - Supabase is the backend: Postgres, Auth and Storage.
  - The browser talks to it with the publishable key, which is public.
  - Protection is row-level security: `auth.uid() = user_id` for select, insert, update and delete, and an own-folder rule for Storage.
- **"Can user A see B's projects?"**
  - No: the database refuses it, whatever the UI does. Photos are in a private bucket under `<user_id>/…` and are shown only through 10-minute signed URLs.
  - *Say whether the two-account check was run on the real project.* If not, say it was rehearsed on a local PostgreSQL copy of the migrations.
- **"Why not React Router?"**
  - It is not in the allowed stack.
  - The navigation slice is the source of truth, and `history.ts` mirrors it to `#/…` URLs, so Back, Forward, reload and deep links work.
  - Hash URLs need no server rewrites on static hosting.
- **"What if saving fails halfway?"**
  - The project id is created once per draft.
  - Retries reuse it: an upload that already exists counts as done, and a duplicate insert is recognised.
  - So a retry cannot create a second project. The draft is cleared only after success.
- **"Why codes instead of names?"**
  - Labels change; codes do not.
  - Migration 003 converts old labels and adds `NOT VALID` checks, so existing rows are never rewritten blindly. The app reads both, so it works before and after.
- **"How did you test it?"**
  - Lint, type check and build run in CI.
  - A Playwright journey runs against a **mocked** Supabase: 74 checks, scripts in `qa/browser/`.
  - 54 screen-and-width combinations.
  - Keyboard, reduced motion and 3D fallbacks.
  - A local PostgreSQL rehearsal of the policies.
  - The real Supabase check is manual (§B).
  - Not done: screen readers, Safari, Firefox and real phones.
- **"Performance?"**
  - First-load JavaScript went from one 675 kB chunk to 524 kB (173 kB gzip).
  - Screens, the Supabase SDK and three.js load on demand.
  - No Lighthouse score was measured.
- **"Is it AI?"** See §G. Be direct: not yet, and why.
- **"What is left?"**
  - The real two-account check (if not done tonight).
  - Running 003.
  - Hosting and deployment.
  - Privacy facts the owner must confirm.
  - Mentor decisions S-01.
