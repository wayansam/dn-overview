-- Run with `npm run db:test`. Everything is rolled back at the end.
begin;
create extension if not exists pgtap with schema extensions;
select plan(47);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

-- ------------------------------------------------------------ Structure

select is_empty(
  $$ select tablename from pg_tables where schemaname = 'private' and not rowsecurity $$,
  'every private table has row level security'
);
select is_empty(
  $$ select policyname from pg_policies where schemaname = 'private' $$,
  'no policy opens a private table'
);
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'private' and c.relkind = 'r'
       and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'user_id')
       and not exists (select 1 from pg_constraint f where f.conrelid = c.oid
         and f.confrelid = 'auth.users'::regclass and f.confdeltype = 'c') $$,
  'every table with a user_id is deleted with the account'
);
select is_empty(
  $$ select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and p.prosecdef
       and not coalesce(p.proconfig @> array['search_path=""'], false) $$,
  'security definer functions pin an empty search_path'
);

-- ------------------------------------------------------- Not signed in

set local role anon;
select throws_ok($$ select public.sync_pull() $$, '42501', null, 'anon cannot pull');
select throws_ok($$ select public.sync_push('[]') $$, '42501', null, 'anon cannot push');
select throws_ok($$ select public.delete_my_account() $$, '42501', null, 'anon cannot delete an account');
select throws_ok($$ select * from private.user_data $$, '42501', null, 'anon cannot read the table');

set local role authenticated;
select throws_ok($$ select public.sync_pull() $$, 'PT401', 'sync_not_signed_in', 'a token without a user is refused');

-- ---------------------------------------------------- Push and pull (A)

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is(public.sync_pull(), '[]'::jsonb, 'a new user has no data');
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"a1","base_revision":0},
                     {"key":"TODOS_DN","value":"t1","base_revision":0}]'),
  '[{"key":"TASKS_DN","status":"ok","revision":1},
    {"key":"TODOS_DN","status":"ok","revision":1}]'::jsonb,
  'new keys are saved at revision 1'
);
select is(jsonb_array_length(public.sync_pull()), 2, 'pull without revisions returns everything');
select is(
  public.sync_pull('{"TASKS_DN":1,"TODOS_DN":1}'), '[]'::jsonb,
  'pull returns nothing when up to date'
);
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"a2","base_revision":1}]') -> 0 ->> 'revision', '2',
  'an update raises the revision'
);
select is(
  (select jsonb_agg(c - 'updated_at') from jsonb_array_elements(public.sync_pull('{"TASKS_DN":1,"TODOS_DN":1}')) c),
  '[{"key":"TASKS_DN","value":"a2","revision":2}]'::jsonb,
  'pull returns only the key that changed'
);
select is(jsonb_array_length(public.sync_pull('{"TASKS_DN":"x","TODOS_DN":1}')), 1, 'a malformed revision counts as unknown');

-- Conflicts
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"old device","base_revision":1}]'),
  '[{"key":"TASKS_DN","status":"conflict","revision":2}]'::jsonb,
  'an old revision is refused'
);
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"new device","base_revision":0}]') -> 0 ->> 'status', 'conflict',
  'a new device cannot overwrite existing data blindly'
);
select is(
  public.sync_push('[{"key":"CHARACTERS_DN","value":"c","base_revision":7}]'),
  '[{"key":"CHARACTERS_DN","status":"conflict","revision":0}]'::jsonb,
  'a revision for a key the cloud does not have is a conflict'
);
select is(public.sync_pull('{"TODOS_DN":1}') -> 0 ->> 'value', 'a2', 'refused pushes change nothing');
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"a2","base_revision":1}]'),
  '[{"key":"TASKS_DN","status":"ok","revision":2}]'::jsonb,
  'identical data is not a conflict'
);
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"stale","base_revision":1},
                     {"key":"TODOS_DN","value":"t2","base_revision":1}]'),
  '[{"key":"TASKS_DN","status":"conflict","revision":2},
    {"key":"TODOS_DN","status":"ok","revision":2}]'::jsonb,
  'one conflict does not stop the other keys'
);

-- Deletions
select is(
  public.sync_push('[{"key":"TODOS_DN","value":null,"base_revision":2}]') -> 0 ->> 'revision', '3',
  'a key can be deleted'
);
select is(
  public.sync_pull('{"TASKS_DN":2,"TODOS_DN":2}') -> 0 -> 'value', 'null'::jsonb,
  'other devices see the deletion'
);
select is(
  public.sync_push('[{"key":"TODOS_DN","value":"t3","base_revision":3}]') -> 0 ->> 'revision', '4',
  'a deleted key can come back'
);

-- Bad input
select is(
  public.sync_push('[{"key":"LAST_SCREEN_DN","value":"x","base_revision":0}]') -> 0 ->> 'status', 'invalid_key',
  'a key that is not synced is refused'
);
select is(
  (select array_agg(r ->> 'status') from jsonb_array_elements(public.sync_push(
    '[5, {"key":"TASKS_DN","value":7,"base_revision":2}, {"key":"TASKS_DN","base_revision":2},
      {"key":"TASKS_DN","value":"x"}, {"key":"TASKS_DN","value":"x","base_revision":-1}]')) r),
  array_fill('invalid_key'::text, array[5]),
  'malformed changes are refused one by one'
);
select is(
  public.sync_push(jsonb_build_array(jsonb_build_object(
    'key', 'DARK_MODE_DN', 'value', repeat('x', 500001), 'base_revision', 0))) -> 0 ->> 'status', 'too_large',
  'a value over the limit is refused'
);
select is(
  public.sync_push(jsonb_build_array(jsonb_build_object(
    'key', 'DARK_MODE_DN', 'value', repeat('x', 500000), 'base_revision', 0))) -> 0 ->> 'status', 'ok',
  'a value at the limit is saved'
);
select throws_ok($$ select public.sync_push('{}') $$, 'PT400', 'sync_bad_request', 'changes must be a list');
select throws_ok($$ select public.sync_push(null) $$, 'PT400', 'sync_bad_request', 'changes are required');
select throws_ok(
  $$ select public.sync_push((select jsonb_agg(i) from generate_series(1, 51) i)) $$,
  'PT400', 'sync_bad_request', 'a push has a maximum number of changes'
);

-- ------------------------------------------------- Users are separated

select throws_ok($$ select * from private.user_data $$, '42501', null, 'a signed-in user cannot read the table');
select throws_ok($$ insert into private.sync_blocked values (auth.uid()) $$, '42501', null, 'nor write to one');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is(public.sync_pull(), '[]'::jsonb, 'B does not see the data of A');
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"b1","base_revision":2}]') -> 0 ->> 'status', 'conflict',
  'B cannot update the row of A'
);
select is(
  public.sync_push('[{"key":"TASKS_DN","value":"b1","base_revision":0}]') -> 0 ->> 'revision', '1',
  'B gets a row of their own'
);

-- --------------------------------------------------------------- Limits

reset role;
select results_eq(
  $$ select value from private.user_data where key = 'TASKS_DN' order by user_id $$,
  array['a2', 'b1'], 'each user kept their own value'
);
select results_eq(
  $$ select downloads, uploads, bytes_sent from private.sync_usage where user_id::text like '%b' $$,
  $$ values (0, 2, 0::bigint) $$, 'empty pulls are not counted, pushes are'
);
update private.sync_usage set downloads = 199 where user_id::text like '%b';
update private.sync_upload_window set uploads = 100 where user_id::text like '%b';

set local role authenticated;
select lives_ok($$ select public.sync_pull() $$, 'download 200 of the day works');
select throws_ok($$ select public.sync_pull() $$, 'PT429', 'sync_daily_limit', 'download 201 is refused');
select throws_ok($$ select public.sync_push('[]') $$, 'PT429', 'sync_rate_limit', 'upload 101 in 5 minutes is refused');

reset role;
update private.sync_upload_window set started_at = now() - interval '5 minutes' where user_id::text like '%b';
set local role authenticated;
select lives_ok($$ select public.sync_push('[]') $$, 'uploads work again in the next window');

-- --------------------------------------------- Blocking and deleting

reset role;
insert into private.sync_blocked (user_id) values ('00000000-0000-0000-0000-00000000000b');
update auth.users set banned_until = now() + interval '1 day' where id::text like '%a';
set local role authenticated;
select throws_ok($$ select public.sync_push('[]') $$, 'PT403', 'sync_blocked', 'a blocked user cannot sync');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$ select public.sync_pull() $$, 'PT403', 'sync_blocked', 'a ban applies before the token expires');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select public.delete_my_account();
select throws_ok($$ select public.sync_pull() $$, 'PT401', 'sync_not_signed_in', 'the token of a deleted account stops working');

reset role;
select results_eq(
  $$ select (select count(*) from auth.users where id::text like '00000000-0000-0000-0000-00000000000_'),
            (select count(*) from private.user_data where user_id::text like '%00b'),
            (select count(*) from private.sync_usage where user_id::text like '%00b'),
            (select count(*) from private.sync_blocked),
            (select count(*) from private.user_data where user_id::text like '%00a') $$,
  $$ values (1::bigint, 0::bigint, 0::bigint, 0::bigint, 3::bigint) $$,
  'deleting an account removes all its data and nobody else''s'
);

select * from finish();
rollback;
