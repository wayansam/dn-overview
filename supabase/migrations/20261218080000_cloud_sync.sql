-- Cloud sync: one row per user and localStorage key.
--
-- The tables live in `private`, which the Data API does not expose. The app
-- only calls the functions at the end of this file. They run as the owner
-- (security definer), so every query in them must filter on the signed-in user.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------- Tables

-- Keys that may be synced. Mirrors BACKUP_KEYS in src/utils/backup.util.ts
-- (checked by src/utils/syncKeys.test.ts): a new synced key needs a migration
-- that inserts it here.
create table private.sync_keys (
  key text primary key
);

insert into private.sync_keys (key) values
  ('DARK_MODE_DN'),
  ('IMG_ENABLED_DN'),
  ('IMG_DATA_DN'),
  ('KEEP_SCREEN_DN'),
  ('CHARACTERS_DN'),
  ('CHARACTER_COLUMNS_DN'),
  ('GENERAL_WIDGETS_DN'),
  ('TASKS_DN'),
  ('TODOS_DN');

create table private.user_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null references private.sync_keys (key),
  -- The raw localStorage string. Null means the key was deleted: the row stays
  -- so other devices learn about it.
  value text check (char_length(value) <= 500000),
  -- Goes up by one on every change. A push must name the one it is based on.
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Per user and UTC day, to find heavy users and enforce the daily limit.
create table private.sync_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  -- Only pulls that returned data: a check that finds nothing new is free.
  downloads integer not null default 0,
  uploads integer not null default 0,
  bytes_sent bigint not null default 0,
  primary key (user_id, day)
);

-- Uploads in the current 5 minute window.
create table private.sync_upload_window (
  user_id uuid primary key references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  uploads integer not null default 1
);

-- Add a user here to stop their sync at once.
create table private.sync_blocked (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Second lock: without policies, nobody but the owner can read or write, even
-- if the schema is exposed by mistake.
alter table private.sync_keys enable row level security;
alter table private.user_data enable row level security;
alter table private.sync_usage enable row level security;
alter table private.sync_upload_window enable row level security;
alter table private.sync_blocked enable row level security;

-- --------------------------------------------------------------- Helpers

-- The signed-in user, or an error. An access token outlives its account and a
-- ban by up to an hour, so both are checked against the database.
-- PTxxx codes become the HTTP status of the response.
create function private.require_sync_user()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from auth.users where id = uid) then
    raise sqlstate 'PT401' using message = 'sync_not_signed_in';
  end if;
  if exists (select 1 from private.sync_blocked where user_id = uid)
    or exists (select 1 from auth.users where id = uid and banned_until > now())
  then
    raise sqlstate 'PT403' using message = 'sync_blocked';
  end if;
  return uid;
end;
$$;

-- ------------------------------------------------- Functions for the app

-- known: the revisions this device has, {"TASKS_DN": 4, ...}.
-- Returns only what differs: [{key, value, revision, updated_at}, ...], with a
-- null value for a deleted key.
create function public.sync_pull(known jsonb default '{}')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  daily_limit constant integer := 200;
  uid uuid := private.require_sync_user();
  today date := (now() at time zone 'utc')::date;
  changes jsonb;
  size bigint;
  used integer;
begin
  -- Compared as text, so a malformed revision counts as "not known".
  select
    jsonb_agg(
      jsonb_build_object(
        'key', d.key,
        'value', d.value,
        'revision', d.revision,
        'updated_at', d.updated_at
      )
      order by d.key
    ),
    sum(coalesce(octet_length(d.value), 0))
  into changes, size
  from private.user_data d
  where d.user_id = uid
    and (known ->> d.key) is distinct from d.revision::text;

  if changes is null then
    return '[]'::jsonb;
  end if;

  insert into private.sync_usage as u (user_id, day, downloads, bytes_sent)
  values (uid, today, 1, size)
  on conflict (user_id, day) do update
    set downloads = u.downloads + 1,
        bytes_sent = u.bytes_sent + excluded.bytes_sent
  returning u.downloads into used;

  if used > daily_limit then
    raise sqlstate 'PT429' using message = 'sync_daily_limit';
  end if;

  return changes;
end;
$$;

-- changes: [{key, value, base_revision}, ...]. A null value deletes the key;
-- base_revision is the revision the change is based on, 0 for a new key.
-- Each key is handled on its own. Returns [{key, status, revision}, ...]:
--   ok           saved, with its new revision
--   conflict     another device saved first; revision is the current one
--   invalid_key  not a synced key, or the change is malformed
--   too_large    over the size limit
create function public.sync_push(changes jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_length constant integer := 500000;
  max_changes constant integer := 50;
  window_limit constant integer := 100;
  window_length constant interval := interval '5 minutes';
  uid uuid := private.require_sync_user();
  today date := (now() at time zone 'utc')::date;
  used integer;
  change jsonb;
  change_key text;
  new_value text;
  base bigint;
  saved bigint;
  current_row private.user_data;
  results jsonb := '[]'::jsonb;
  status text;
begin
  if changes is null
    or jsonb_typeof(changes) <> 'array'
    or jsonb_array_length(changes) > max_changes
  then
    raise sqlstate 'PT400' using message = 'sync_bad_request';
  end if;

  insert into private.sync_upload_window as w (user_id)
  values (uid)
  on conflict (user_id) do update
    set started_at = case
          when w.started_at <= now() - window_length then now()
          else w.started_at
        end,
        uploads = case
          when w.started_at <= now() - window_length then 1
          else w.uploads + 1
        end
  returning w.uploads into used;

  if used > window_limit then
    raise sqlstate 'PT429' using message = 'sync_rate_limit';
  end if;

  insert into private.sync_usage as u (user_id, day, uploads)
  values (uid, today, 1)
  on conflict (user_id, day) do update set uploads = u.uploads + 1;

  -- Keep 90 days of usage.
  delete from private.sync_usage where user_id = uid and day < today - 90;

  for change in select * from jsonb_array_elements(changes) loop
    change_key := change ->> 'key';
    new_value := change ->> 'value';
    saved := null;

    if jsonb_typeof(change) <> 'object'
      or not exists (select 1 from private.sync_keys k where k.key = change_key)
      or coalesce(jsonb_typeof(change -> 'value'), '') not in ('string', 'null')
      or coalesce(change ->> 'base_revision', '') !~ '^[0-9]{1,15}$'
    then
      status := 'invalid_key';
    elsif char_length(new_value) > max_length then
      status := 'too_large';
    else
      base := (change ->> 'base_revision')::bigint;
      if base = 0 then
        insert into private.user_data (user_id, key, value)
        values (uid, change_key, new_value)
        on conflict (user_id, key) do nothing
        returning revision into saved;
      else
        update private.user_data d
        set value = new_value, revision = d.revision + 1, updated_at = now()
        where d.user_id = uid and d.key = change_key and d.revision = base
        returning d.revision into saved;
      end if;

      if saved is not null then
        status := 'ok';
      else
        select * into current_row
        from private.user_data d
        where d.user_id = uid and d.key = change_key;
        saved := coalesce(current_row.revision, 0);
        -- Both devices ended up with the same data: nothing to resolve.
        status := case
          when current_row.revision is not null
            and current_row.value is not distinct from new_value
          then 'ok' else 'conflict'
        end;
      end if;
    end if;

    results := results || jsonb_build_object(
      'key', change_key, 'status', status, 'revision', saved
    );
  end loop;

  return results;
end;
$$;

-- Deletes the account. Every table above follows through `on delete cascade`,
-- and so should any table added later. Allowed for blocked users too.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise sqlstate 'PT401' using message = 'sync_not_signed_in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- --------------------------------------------------------------- Access

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

-- Supabase grants new public functions to every API role: take that back, then
-- allow signed-in users only.
revoke all on function public.sync_pull(jsonb) from public, anon;
revoke all on function public.sync_push(jsonb) from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.sync_pull(jsonb) to authenticated;
grant execute on function public.sync_push(jsonb) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
