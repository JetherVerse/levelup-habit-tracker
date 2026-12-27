-- Level Up habit tracker: database schema
-- Run this whole file once in your Supabase project's SQL editor.
-- Then set your one-time setup code (see the last statement in this file).

create extension if not exists pgcrypto with schema extensions;

create schema if not exists lvl;
revoke all on schema lvl from public, anon, authenticated;

-- ---------- tables ----------
create table if not exists lvl.owner (
  id smallint primary key default 1 check (id = 1),
  pass_hash text,
  claim_hash text,
  failed_count int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into lvl.owner(id) values (1) on conflict do nothing;

create table if not exists lvl.sessions (
  token_hash text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- API keys for AI assistants (Claude, ChatGPT, Grok, bots). Stored hashed.
create table if not exists lvl.agent_keys (
  id bigint generated always as identity primary key,
  key_hash text not null unique,
  label text check (char_length(label) <= 60),
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- one row per habit per day when done
create table if not exists lvl.habit_checks (
  day date not null,
  habit smallint not null check (habit between 1 and 30),
  done boolean not null default true,
  source text not null default 'app' check (source in ('app','agent')),
  updated_at timestamptz not null default now(),
  primary key (day, habit)
);

create table if not exists lvl.day_meta (
  day date primary key,
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 16),
  mood smallint check (mood between 1 and 5),
  pages_read int check (pages_read between 0 and 2000),
  challenge_done boolean not null default false,
  win text check (char_length(win) <= 500),
  note text check (char_length(note) <= 2000),
  updated_at timestamptz not null default now()
);

create table if not exists lvl.target_events (
  id bigint generated always as identity primary key,
  target_key text not null check (char_length(target_key) <= 40),
  day date not null,
  amount int not null default 1 check (amount between -100 and 100),
  label text check (char_length(label) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists target_events_key_day on lvl.target_events (target_key, day);

create table if not exists lvl.milestones (
  key text primary key check (char_length(key) <= 40),
  done_at date,
  updated_at timestamptz not null default now()
);

create table if not exists lvl.rewards (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  reward text check (char_length(reward) <= 200),
  claimed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists lvl.settings (
  key text primary key check (char_length(key) <= 40),
  value jsonb not null,
  updated_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['owner','sessions','agent_keys','habit_checks','day_meta','target_events','milestones','rewards','settings'] loop
    execute format('alter table lvl.%I enable row level security', t);
  end loop;
end $$;
revoke all on all tables in schema lvl from public, anon, authenticated;

-- ---------- helpers (not callable from the API) ----------
create or replace function lvl._new_session() returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from lvl.sessions where expires_at < now();
  insert into lvl.sessions(token_hash, expires_at)
    values (encode(extensions.digest(t, 'sha256'), 'hex'), now() + interval '120 days');
  return t;
end $$;

-- accepts an app session token (owner)
create or replace function lvl._check_session(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or not exists (
    select 1 from lvl.sessions
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') and expires_at > now()
  ) then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
end $$;

-- accepts an app session token or an assistant key; returns 'app' or 'agent'
create or replace function lvl._check(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  if p_token is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  h := encode(extensions.digest(p_token, 'sha256'), 'hex');
  if exists (select 1 from lvl.sessions where token_hash = h and expires_at > now()) then
    return 'app';
  end if;
  update lvl.agent_keys set last_used_at = now() where key_hash = h;
  if found then return 'agent'; end if;
  raise exception 'not_signed_in' using errcode = '28000';
end $$;

create or replace function lvl._day_ok(d date) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if d is null or d < date '2020-01-01' or d > date '2100-12-31' then
    raise exception 'day_out_of_range';
  end if;
end $$;

-- run this yourself in the SQL editor to set or reset the one-time setup code
create or replace function lvl.set_setup_code(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(p_code,'')) < 8 then raise exception 'use at least 8 characters'; end if;
  update lvl.owner set claim_hash = extensions.crypt(upper(trim(p_code)), extensions.gen_salt('bf', 10)),
    failed_count = 0, locked_until = null, updated_at = now() where id = 1;
  return 'setup code saved';
end $$;

-- run this yourself to start over with a new passphrase (keeps your data)
create or replace function lvl.reset_passphrase() returns text
language plpgsql security definer set search_path = '' as $$
begin
  update lvl.owner set pass_hash = null, failed_count = 0, locked_until = null, updated_at = now() where id = 1;
  delete from lvl.sessions;
  return 'passphrase cleared: open the app and use a setup code again';
end $$;

-- ---------- public RPCs ----------
create or replace function public.lvl_status() returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object('claimed', pass_hash is not null, 'ready', claim_hash is not null or pass_hash is not null)
  from lvl.owner where id = 1;
$$;

create or replace function public.lvl_claim(p_code text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o lvl.owner;
begin
  select * into o from lvl.owner where id = 1 for update;
  if o.pass_hash is not null then raise exception 'already_claimed'; end if;
  if o.claim_hash is null then return jsonb_build_object('ok', false, 'error', 'no_setup_code'); end if;
  if o.locked_until is not null and o.locked_until > now() then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  if char_length(coalesce(p_pass,'')) < 8 then return jsonb_build_object('ok', false, 'error', 'pass_too_short'); end if;
  if extensions.crypt(upper(trim(coalesce(p_code,''))), o.claim_hash) <> o.claim_hash then
    update lvl.owner set failed_count = failed_count + 1,
      locked_until = case when failed_count + 1 >= 5 then now() + interval '15 minutes' else null end
      where id = 1;
    return jsonb_build_object('ok', false, 'error', 'bad_code');
  end if;
  update lvl.owner set pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf', 10)),
    claim_hash = null, failed_count = 0, locked_until = null, updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'token', lvl._new_session());
end $$;

create or replace function public.lvl_login(p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o lvl.owner;
begin
  select * into o from lvl.owner where id = 1 for update;
  if o.pass_hash is null then return jsonb_build_object('ok', false, 'error', 'not_claimed'); end if;
  if o.locked_until is not null and o.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked', 'until', o.locked_until);
  end if;
  if extensions.crypt(coalesce(p_pass,''), o.pass_hash) <> o.pass_hash then
    update lvl.owner set failed_count = failed_count + 1,
      locked_until = case when failed_count + 1 >= 5 then now() + interval '15 minutes' else null end
      where id = 1;
    return jsonb_build_object('ok', false, 'error', 'bad_pass');
  end if;
  update lvl.owner set failed_count = 0, locked_until = null where id = 1;
  return jsonb_build_object('ok', true, 'token', lvl._new_session());
end $$;

create or replace function public.lvl_logout(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from lvl.sessions where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.lvl_get_all(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check(p_token);
  return jsonb_build_object(
    'checks', coalesce((select jsonb_agg(jsonb_build_object('d', day, 'h', habit)) from lvl.habit_checks where done), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(to_jsonb(m) - 'updated_at') from lvl.day_meta m), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'k', target_key, 'd', day, 'a', amount, 'l', label) order by day, id) from lvl.target_events), '[]'::jsonb),
    'milestones', coalesce((select jsonb_object_agg(key, done_at) from lvl.milestones where done_at is not null), '{}'::jsonb),
    'rewards', coalesce((select jsonb_object_agg(month, jsonb_build_object('reward', reward, 'claimed_at', claimed_at)) from lvl.rewards), '{}'::jsonb),
    'settings', coalesce((select jsonb_object_agg(key, value) from lvl.settings), '{}'::jsonb)
  );
end $$;

create or replace function public.lvl_set_check(p_token text, p_day date, p_habit int, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare src text;
begin
  src := lvl._check(p_token);
  perform lvl._day_ok(p_day);
  if p_habit < 1 or p_habit > 30 then raise exception 'bad_habit'; end if;
  if p_done then
    insert into lvl.habit_checks(day, habit, done, source) values (p_day, p_habit, true, src)
      on conflict (day, habit) do update set done = true, source = excluded.source, updated_at = now();
  else
    delete from lvl.habit_checks where day = p_day and habit = p_habit;
  end if;
end $$;

-- replaces the whole day record (used by the app)
create or replace function public.lvl_set_day(p_token text, p_day date, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check(p_token);
  perform lvl._day_ok(p_day);
  insert into lvl.day_meta(day, sleep_hours, mood, pages_read, challenge_done, win, note)
  values (p_day,
    nullif(p_data->>'sleep_hours','')::numeric, nullif(p_data->>'mood','')::smallint,
    nullif(p_data->>'pages_read','')::int, coalesce((p_data->>'challenge_done')::boolean, false),
    nullif(p_data->>'win',''), nullif(p_data->>'note',''))
  on conflict (day) do update set
    sleep_hours = excluded.sleep_hours, mood = excluded.mood, pages_read = excluded.pages_read,
    challenge_done = excluded.challenge_done, win = excluded.win, note = excluded.note, updated_at = now();
end $$;

-- updates only the fields given (used by assistants)
create or replace function public.lvl_patch_day(p_token text, p_day date, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check(p_token);
  perform lvl._day_ok(p_day);
  insert into lvl.day_meta(day) values (p_day) on conflict do nothing;
  update lvl.day_meta set
    sleep_hours = case when p_data ? 'sleep_hours' then nullif(p_data->>'sleep_hours','')::numeric else sleep_hours end,
    mood = case when p_data ? 'mood' then nullif(p_data->>'mood','')::smallint else mood end,
    pages_read = case when p_data ? 'pages_read' then nullif(p_data->>'pages_read','')::int else pages_read end,
    challenge_done = case when p_data ? 'challenge_done' then coalesce((p_data->>'challenge_done')::boolean, false) else challenge_done end,
    win = case when p_data ? 'win' then nullif(p_data->>'win','') else win end,
    note = case when p_data ? 'note' then nullif(p_data->>'note','') else note end,
    updated_at = now()
  where day = p_day;
end $$;

create or replace function public.lvl_add_event(p_token text, p_key text, p_day date, p_amount int, p_label text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  perform lvl._check(p_token);
  perform lvl._day_ok(p_day);
  insert into lvl.target_events(target_key, day, amount, label)
    values (p_key, p_day, coalesce(p_amount, 1), nullif(p_label, '')) returning id into new_id;
  return new_id;
end $$;

create or replace function public.lvl_delete_event(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check(p_token);
  delete from lvl.target_events where id = p_id;
end $$;

create or replace function public.lvl_set_milestone(p_token text, p_key text, p_done date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check(p_token);
  insert into lvl.milestones(key, done_at) values (p_key, p_done)
    on conflict (key) do update set done_at = excluded.done_at, updated_at = now();
end $$;

create or replace function public.lvl_set_reward(p_token text, p_month text, p_reward text, p_claimed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check_session(p_token);
  insert into lvl.rewards(month, reward, claimed_at)
    values (p_month, nullif(p_reward, ''), case when p_claimed then now() end)
  on conflict (month) do update set reward = excluded.reward,
    claimed_at = case when p_claimed then coalesce(lvl.rewards.claimed_at, now()) else null end,
    updated_at = now();
end $$;

create or replace function public.lvl_set_setting(p_token text, p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check_session(p_token);
  insert into lvl.settings(key, value) values (p_key, p_value)
    on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

-- assistant keys: only the signed-in owner can manage them
create or replace function public.lvl_create_agent_key(p_token text, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k text := 'lvlk_' || encode(extensions.gen_random_bytes(24), 'hex'); new_id bigint;
begin
  perform lvl._check_session(p_token);
  insert into lvl.agent_keys(key_hash, label)
    values (encode(extensions.digest(k, 'sha256'), 'hex'), left(nullif(p_label,''), 60)) returning id into new_id;
  return jsonb_build_object('id', new_id, 'key', k);
end $$;

create or replace function public.lvl_list_agent_keys(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check_session(p_token);
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'label', label, 'created_at', created_at, 'last_used_at', last_used_at) order by id)
    from lvl.agent_keys), '[]'::jsonb);
end $$;

create or replace function public.lvl_revoke_agent_key(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform lvl._check_session(p_token);
  delete from lvl.agent_keys where id = p_id;
end $$;

-- ---------- permissions: only the RPCs above are reachable with the publishable key ----------
revoke all on all functions in schema lvl from public, anon, authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'lvl\_%' loop
    execute format('revoke all on function %s from public, authenticated', f.sig);
    execute format('grant execute on function %s to anon', f.sig);
  end loop;
end $$;

-- ---------- last step ----------
-- Pick your own one-time setup code (8+ characters), replace the text below, and run it:
-- select lvl.set_setup_code('PICK-A-CODE');
