begin;

select plan(5);

-- Dua pengguna tetap; trigger handle_new_user harus membuat baris profiles.
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'a@example.com', now(), now(),
   '{}'::jsonb, '{"display_name":"A"}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'b@example.com', now(), now(),
   '{}'::jsonb, '{"display_name":"B"}'::jsonb);

select is(
  (select country from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'ID'
);

-- as B
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
set local role authenticated;

select is((select count(*)::int from public.titles), 0);

select throws_ok(
  $$insert into public.titles (user_id, type, title) values ('11111111-1111-1111-1111-111111111111', 'film', 'x')$$,
  '42501'
);

-- as A
reset role;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
set local role authenticated;

insert into public.titles (type, title, tmdb_id) values ('film', 'y', 1);

select throws_ok(
  $$insert into public.titles (type, title, tmdb_id) values ('film', 'y', 1)$$,
  '23505'
);

select throws_ok(
  $$insert into public.titles (type, title, rating) values ('film', 'z', 11)$$,
  '23514'
);

select * from finish();

rollback;
