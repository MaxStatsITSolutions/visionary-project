-- 003 · Stable codes for room type, interior style and budget (DEC-015, tasks S-03 / I-03)
--
-- STATUS: prepared and reviewed in a pull request. NOT executed by the app, by CI
-- or by any Claude session. Run it by hand in Supabase Dashboard → SQL Editor,
-- on the development project first, after `001_projects.sql` and `002_storage.sql`.
--
-- What it does
--   1. Converts the display labels that Studio saved before this change
--      ("Living room", "Japandi", "€2,000 – €5,000", …) into the stable codes the
--      app now writes ("living-room", "japandi", "2k-5k", …). Same meaning, new spelling.
--   2. Adds CHECK constraints so new or edited rows can only hold known codes.
--      They are added NOT VALID: existing rows are not re-checked, so a row with a
--      value this script does not recognise is kept exactly as it is (never deleted,
--      never rewritten). Step 4 validates them once the pre-check is empty.
--
-- What it does NOT do
--   - No row is deleted. No unknown value is guessed or replaced.
--   - `updated_at` is left unchanged for converted rows (the trigger is paused
--     inside the transaction), so users do not see a fake "edited" date.
--
-- The app reads both labels and codes (src/content/taxonomy.ts), so it works
-- before and after this migration. Safe to run more than once.

-- ─────────────────────────────────────────────────────────────────────────────
-- 0. PRE-CHECK — run this SELECT on its own first and keep the result.
--    It lists rows whose values will NOT be converted (unknown spellings).
--    Expected result on a project that only used the app: no rows.
-- ─────────────────────────────────────────────────────────────────────────────
-- select id, room_type, interior_style, budget_range
-- from public.projects
-- where regexp_replace(lower(room_type), '[^a-z0-9]', '', 'g') not in
--         ('livingroom','bedroom','kitchen','bathroom','office','homeoffice','diningarea','diningroom')
--   or regexp_replace(lower(interior_style), '[^a-z0-9]', '', 'g') not in
--         ('japandi','wabisabi','midcentury','scandinavian','industrial','mediterranean')
--   or (budget_range is not null and
--       budget_range not in ('under-2k','2k-5k','5k-10k','over-10k') and
--       regexp_replace(lower(budget_range), '[^a-z0-9]', '', 'g') not in
--         ('upto2000','20005000','500010000','over10000'));

begin;

-- Converting spellings is not an edit by the user: keep updated_at as it is.
alter table public.projects disable trigger projects_set_updated_at;

-- 1a. Room type
update public.projects
set room_type = case regexp_replace(lower(room_type), '[^a-z0-9]', '', 'g')
    when 'livingroom' then 'living-room'
    when 'bedroom'    then 'bedroom'
    when 'kitchen'    then 'kitchen'
    when 'bathroom'   then 'bathroom'
    when 'office'     then 'home-office'
    when 'homeoffice' then 'home-office'
    when 'diningarea' then 'dining-room'
    when 'diningroom' then 'dining-room'
  end
where room_type not in ('living-room','bedroom','kitchen','bathroom','home-office','dining-room')
  and regexp_replace(lower(room_type), '[^a-z0-9]', '', 'g') in
      ('livingroom','bedroom','kitchen','bathroom','office','homeoffice','diningarea','diningroom');

-- 1b. Interior style
update public.projects
set interior_style = case regexp_replace(lower(interior_style), '[^a-z0-9]', '', 'g')
    when 'japandi'       then 'japandi'
    when 'wabisabi'      then 'wabi-sabi'
    when 'midcentury'    then 'mid-century'
    when 'scandinavian'  then 'scandinavian'
    when 'industrial'    then 'industrial'
    when 'mediterranean' then 'mediterranean'
  end
where interior_style not in ('japandi','wabi-sabi','mid-century','scandinavian','industrial','mediterranean')
  and regexp_replace(lower(interior_style), '[^a-z0-9]', '', 'g') in
      ('japandi','wabisabi','midcentury','scandinavian','industrial','mediterranean');

-- 1c. Budget range (nullable; "not specified" stays null)
update public.projects
set budget_range = case regexp_replace(lower(budget_range), '[^a-z0-9]', '', 'g')
    when 'upto2000'  then 'under-2k'
    when '20005000'  then '2k-5k'
    when '500010000' then '5k-10k'
    when 'over10000' then 'over-10k'
  end
where budget_range is not null
  and budget_range not in ('under-2k','2k-5k','5k-10k','over-10k')
  and regexp_replace(lower(budget_range), '[^a-z0-9]', '', 'g') in
      ('upto2000','20005000','500010000','over10000');

alter table public.projects enable trigger projects_set_updated_at;

-- 2. Constraints for every new or edited row (existing rows are not re-checked yet).
alter table public.projects drop constraint if exists projects_room_type_code;
alter table public.projects add constraint projects_room_type_code
  check (room_type in ('living-room','bedroom','kitchen','bathroom','home-office','dining-room')) not valid;

alter table public.projects drop constraint if exists projects_interior_style_code;
alter table public.projects add constraint projects_interior_style_code
  check (interior_style in ('japandi','wabi-sabi','mid-century','scandinavian','industrial','mediterranean')) not valid;

alter table public.projects drop constraint if exists projects_budget_range_code;
alter table public.projects add constraint projects_budget_range_code
  check (budget_range is null or budget_range in ('under-2k','2k-5k','5k-10k','over-10k')) not valid;

-- 3. Document the contract in the database itself.
comment on column public.projects.room_type is
  'Stable code: living-room | bedroom | kitchen | bathroom | home-office | dining-room (labels live in the app).';
comment on column public.projects.interior_style is
  'Stable code: japandi | wabi-sabi | mid-century | scandinavian | industrial | mediterranean.';
comment on column public.projects.budget_range is
  'Stable code or null: under-2k | 2k-5k | 5k-10k | over-10k.';

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. OPTIONAL, LATER — only when the PRE-CHECK above returns no rows.
--    Marks the constraints as valid for existing rows too. If a row still has an
--    unknown value this fails without changing anything; fix that row first
--    (the owner can pick a valid value in the app's Edit dialog).
-- ─────────────────────────────────────────────────────────────────────────────
-- alter table public.projects validate constraint projects_room_type_code;
-- alter table public.projects validate constraint projects_interior_style_code;
-- alter table public.projects validate constraint projects_budget_range_code;

-- ─────────────────────────────────────────────────────────────────────────────
-- ROLLBACK (if ever needed): the app reads codes and labels, so dropping the
-- constraints is enough; converted values can stay as codes.
-- ─────────────────────────────────────────────────────────────────────────────
-- alter table public.projects drop constraint if exists projects_room_type_code;
-- alter table public.projects drop constraint if exists projects_interior_style_code;
-- alter table public.projects drop constraint if exists projects_budget_range_code;
