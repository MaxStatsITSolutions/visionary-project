\set ON_ERROR_STOP 0
\set A '''aaaaaaaa-0000-4000-8000-00000000000a'''
\set B '''bbbbbbbb-0000-4000-8000-00000000000b'''
insert into auth.users values (:A, 'a@example.test'), (:B, 'b@example.test');

-- ── A creates a project the way the OLD Studio did (display labels) ──
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-00000000000a","role":"authenticated"}', false);
insert into public.projects (id, title, room_type, interior_style, budget_range, photo_path)
values ('11111111-0000-4000-8000-000000000001', 'A legacy', 'Living room', 'Wabi-sabi', '€2,000 – €5,000',
        'aaaaaaaa-0000-4000-8000-00000000000a/11111111-0000-4000-8000-000000000001/p.jpg');
insert into public.projects (id, title, room_type, interior_style, budget_range)
values ('11111111-0000-4000-8000-000000000002', 'A odd value', 'Garage', 'Mid-century', null);
insert into storage.objects (bucket_id, name)
values ('room-uploads', 'aaaaaaaa-0000-4000-8000-00000000000a/11111111-0000-4000-8000-000000000001/p.jpg');
\echo 'A sees own projects (expect 2):'
select count(*) from public.projects;

-- ── B tries to reach A's data ──
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-00000000000b","role":"authenticated"}', false);
\echo 'B select A project (expect 0):'
select count(*) from public.projects where id = '11111111-0000-4000-8000-000000000001';
\echo 'B update A project (expect UPDATE 0):'
update public.projects set title = 'hacked' where id = '11111111-0000-4000-8000-000000000001';
\echo 'B delete A project (expect DELETE 0):'
delete from public.projects where id = '11111111-0000-4000-8000-000000000001';
\echo 'B insert project owned by A (expect RLS error):'
insert into public.projects (title, room_type, interior_style, user_id) values ('x', 'bedroom', 'japandi', :A);
\echo 'B list A storage objects (expect 0):'
select count(*) from storage.objects where name like 'aaaaaaaa%';
\echo 'B upload into A folder (expect RLS error):'
insert into storage.objects (bucket_id, name) values ('room-uploads', 'aaaaaaaa-0000-4000-8000-00000000000a/x/evil.jpg');
\echo 'B delete A object (expect DELETE 0):'
delete from storage.objects where name like 'aaaaaaaa%';
\echo 'B upload into own folder (expect INSERT 0 1):'
insert into storage.objects (bucket_id, name) values ('room-uploads', 'bbbbbbbb-0000-4000-8000-00000000000b/p/ok.jpg');
\echo 'B upload into other bucket path without folder (expect RLS error):'
insert into storage.objects (bucket_id, name) values ('room-uploads', 'loose.jpg');

-- ── anon ──
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
\echo 'anon count projects (expect 0):'
select count(*) from public.projects;
\echo 'anon insert (expect error):'
insert into public.projects (title, room_type, interior_style) values ('x', 'bedroom', 'japandi');
\echo 'anon storage objects (expect 0):'
select count(*) from storage.objects;
reset role;

\echo 'title of A project still original (expect A legacy):'
select title from public.projects where id = '11111111-0000-4000-8000-000000000001';
