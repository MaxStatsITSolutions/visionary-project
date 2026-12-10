# Local policy test (plain PostgreSQL, not Supabase)

These scripts run the real migrations against a **throwaway local PostgreSQL 16**
database with minimal stand-ins for Supabase's `auth.uid()`, `storage.objects` and
`storage.foldername()`. They exercise the row level security policies with two users
and test migration `003` on rows saved with the old display labels.

They are a policy-level check, **not** a substitute for the two-account check on a
real Supabase project (`docs/SUPABASE_SETUP.md` §5): the stubs are simplified and
Supabase's own roles, grants and Storage API are not involved.

> Never run `00_supabase_stubs.sql` on a Supabase project: it creates schemas and
> roles that Supabase already owns.

## Run

```bash
createdb vz_policy_test
cd supabase
psql -d vz_policy_test \
  -f tests/local/00_supabase_stubs.sql \
  -f migrations/001_projects.sql \
  -f migrations/002_storage.sql \
  -f tests/local/10_rls_and_003_test.sql \
  -f migrations/003_stable_codes.sql \
  -f tests/local/20_after_003_test.sql
dropdb vz_policy_test
```

Each check prints what it expects before the result. Six `ERROR` lines are expected:
four row level security refusals (B inserting a project as A, B uploading into A's
folder, an upload outside any user folder, an anonymous insert) and two check-constraint
refusals after `003` (a label instead of a code, editing a row whose unknown room was
kept until a valid room is chosen).

## Last run

2026-12-10, PostgreSQL 16, all expectations met (recorded in `docs/FINAL_DELIVERY.md`).
