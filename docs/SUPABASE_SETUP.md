# Supabase setup

How to connect your local copy of VISIONARY to Supabase, and how to check that
users cannot see each other's data. Spec references: §10.3, §11, §12.

Without these steps the site runs in **demo mode**: sign-in is simulated (no email is sent),
and projects and photos are kept only in this browser. Every account screen says so.
Demo mode is not a security boundary. Real authentication and RLS need the steps below.

## 1. Environment file

Copy the example and fill in the two values from
Supabase Dashboard → Project Settings → API.

```powershell
Copy-Item .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable (anon) key>
```

- Restart `npm run dev` after changing `.env.local`.
- Both values end up in the browser bundle, so they are public by design.
  **Never** put the `service_role` key, the database password or any AI key here.
- `.env.local` is git-ignored. Do not commit it.

## 2. Database and storage (migrations)

Run the files in `supabase/migrations/` **in order** in Supabase Dashboard → SQL Editor,
on a development project first.

| File | Creates |
|---|---|
| `001_projects.sql` | `public.projects` table, index, `updated_at` trigger, RLS on, four "own rows only" policies |
| `002_storage.sql` | private `room-uploads` bucket (10 MB, JPEG/PNG/WebP), upload/read/delete policies limited to the user's own folder |
| `003_stable_codes.sql` | converts room, direction and budget **labels** saved by older versions into stable **codes** (DEC-022) and adds `NOT VALID` check constraints |

`001` is a first-time migration: running it twice fails because the table already exists.
`002` and `003` are safe to run again.

**Running 003** (needs approval; development project first, then production):

1. Run the commented **pre-check** `SELECT` at the top of the file on its own and keep the result:
   rows whose values will not be converted. Expected on a project used only through the app: none.
2. Run the file. It converts known labels in one transaction, leaves `updated_at` unchanged, never
   deletes a row or guesses an unknown value, and adds the constraints as `NOT VALID`.
3. If the pre-check was empty, run the three `VALIDATE CONSTRAINT` statements at the end of the file.
   Otherwise the owners of those rows pick a known value in the app's edit dialog first.
4. Repeat the two-account check (§5).

The app reads labels and codes, so it works before and after 003. A policy-level rehearsal on plain
PostgreSQL is in `supabase/tests/local/` (not a substitute for §5).

## 3. Auth (magic link)

Supabase Dashboard → Authentication → URL Configuration:

- **Site URL**: the production URL once the site is hosted
- **Redirect URLs**: `http://localhost:5173` (dev), `http://localhost:4173` (`npm run preview`)
  and the production URL — including its path if the site is served from a sub-path

The sign-in email links back to the address the request came from (`origin` + path), so that
address must be in the list. Supabase's built-in email sender allows only a few emails per hour
and **only sends to members of the Supabase organization's team** (others get "Email address not authorized").
Invite a second address to the team for the two-account check, or configure custom SMTP; sign in ahead of a demo.

## 4. Check the connection (development only)

Run `npm run dev`, open **Sign in**. Under the form, **Connection check → Run connection check**
sends real requests and shows what Supabase answered. The panel exists only in development builds;
it is not part of `npm run build` output, so visitors never see hosts, emails or schema hints.

## 5. Two-account RLS check (required, §11.3)

Do this after every change to tables, policies or data access. You need two users,
**A** and **B** (two different emails; sign in once with each so they exist under
Authentication → Users).

**In the app**

1. **A** signs in, creates a project in **Studio** with a photo, and sees it in **My projects**.
2. **B** signs in (another browser or a private window).
   - [ ] B's **My projects** does not list A's project.

**In the database, acting as B** (Dashboard → SQL Editor → role selector at the bottom:
choose **authenticated** and **impersonate user B**). Replace `<A_PROJECT_ID>` and
`<A_USER_ID>` with A's values from Table Editor → `projects`.

```sql
-- Each of these must return 0 rows / affect 0 rows.
select * from public.projects where id = '<A_PROJECT_ID>';
update public.projects set title = 'hacked' where id = '<A_PROJECT_ID>' returning id;
delete from public.projects where id = '<A_PROJECT_ID>' returning id;
select name from storage.objects where bucket_id = 'room-uploads' and name like '<A_USER_ID>/%';

-- Each of these must fail with "new row violates row-level security policy".
insert into public.projects (user_id, title, room_type, interior_style)
values ('<A_USER_ID>', 'not mine', 'kitchen', 'japandi');
insert into storage.objects (bucket_id, name)
values ('room-uploads', '<A_USER_ID>/<A_PROJECT_ID>/not-mine.jpg');
```

- [ ] The first four return nothing and the two inserts are refused. Then check in Table Editor
  that A's project still has its original title and A's photo is still in Storage.

**Signed out** (role selector: **anon**):

```sql
select count(*) from public.projects;  -- must be 0
```

- [ ] Returns 0.

**Delete as A** (in the app):

- [ ] The project disappears from **My projects**, its row is gone from `projects`,
  and its photo is gone from Storage → `room-uploads/<A_USER_ID>/<project id>/`.

A hidden button is not protection: every check above must be refused by the database itself.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Supabase is not configured" | `.env.local` missing or still has `YOUR_PROJECT_REF`; restart `npm run dev` |
| Magic link opens a blank or wrong page | Redirect URL not added in Authentication → URL Configuration |
| "Too many emails were sent" | Supabase's email rate limit; wait a few minutes |
| Saving a project says "permission" | Signed out or session expired, or migration `001` policies missing |
| Photo upload fails | Migration `002` not run, file over 10 MB, or not JPEG/PNG/WebP |
| "Check constraint" error when saving | Migration `003` is applied but an old browser tab still sends labels; reload the page |
| Sign-in link says it expired | Links are single-use and short-lived; request a new one (60 s cooldown) |
