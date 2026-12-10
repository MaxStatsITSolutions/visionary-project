\set ON_ERROR_STOP 0
\echo 'After 003 — converted values and unchanged updated_at:'
select id, room_type, interior_style, budget_range, updated_at = created_at as updated_at_untouched from public.projects order by id;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-00000000000a","role":"authenticated"}', false);
\echo 'Insert with a label (expect check violation 23514):'
insert into public.projects (title, room_type, interior_style) values ('new', 'Living room', 'japandi');
\echo 'Insert with codes (expect INSERT 0 1):'
insert into public.projects (title, room_type, interior_style, budget_range) values ('new', 'kitchen', 'industrial', '5k-10k');
\echo 'Edit title of row with unknown room "Garage" (expect check violation — owner must pick a room):'
update public.projects set title = 'renamed' where id = '11111111-0000-4000-8000-000000000002';
\echo 'Edit same row choosing a valid room (expect UPDATE 1):'
update public.projects set title = 'renamed', room_type = 'home-office' where id = '11111111-0000-4000-8000-000000000002';
reset role;
\echo 'Validate constraints now that no unknown values remain (expect ALTER TABLE x3):'
alter table public.projects validate constraint projects_room_type_code;
alter table public.projects validate constraint projects_interior_style_code;
alter table public.projects validate constraint projects_budget_range_code;
