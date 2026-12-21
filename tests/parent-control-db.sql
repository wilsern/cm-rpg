\set ON_ERROR_STOP on
-- Mock the Supabase roles and auth.uid() only. The migration and queries are real PostgreSQL.
create role anon;
create role authenticated;
create schema extensions;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$
  select nullif(current_setting('test.parent_uid',true),'')::uuid
$$;
\ir ../supabase/migrations/202612210001_parent_control.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
set role anon;
select public.rpg_tablet_control('pair',jsonb_build_object('secret',repeat('a',64)))->>'code' as code \gset
select public.rpg_tablet_control('pair',jsonb_build_object('secret',repeat('b',64)))->>'code' as code_two \gset
do $$ begin
  if has_function_privilege(current_user,'public.rpg_parent_control(text,jsonb)','EXECUTE') then raise exception 'anonymous parent access'; end if;
  if has_schema_privilege(current_user,'rpg_parent','USAGE') then raise exception 'anonymous schema access'; end if;
end $$;
reset role;
set role authenticated;
set test.parent_uid = '00000000-0000-0000-0000-000000000001';
select public.rpg_parent_control('pair',jsonb_build_object('code',:'code','name','Tablet 1','requestId',gen_random_uuid()))->>'device' as tablet \gset
select public.rpg_parent_control('pair',jsonb_build_object('code',:'code_two','name','Tablet 2','requestId',gen_random_uuid()))->>'device' as tablet_two \gset
select set_config('test.tablet',:'tablet',false);
select set_config('test.code',:'code',false);
do $$ begin
  if (public.rpg_parent_control('pair',jsonb_build_object('code',current_setting('test.code'),'name','Again','requestId',gen_random_uuid()))->>'error') is null then raise exception 'pairing replay worked'; end if;
  if has_function_privilege(current_user,'public.rpg_tablet_control(text,jsonb)','EXECUTE') then raise exception 'role can call tablet API'; end if;
end $$;
set test.parent_uid = '00000000-0000-0000-0000-000000000002';
do $$ begin
  if jsonb_array_length(public.rpg_parent_control('list')->'devices') <> 0 then raise exception 'cross-family visibility'; end if;
  if public.rpg_parent_control('lock',jsonb_build_object('device',current_setting('test.tablet'),'on',true,'requestId',gen_random_uuid()))->>'error' is null then raise exception 'cross-family control'; end if;
end $$;
set test.parent_uid = '00000000-0000-0000-0000-000000000001';
select public.rpg_parent_control('lock','{"on":true,"requestId":"00000000-0000-0000-0000-000000000003"}')->>'revision' as revision \gset
select set_config('test.revision',:'revision',false);
do $$ begin
  if public.rpg_parent_control('lock','{"on":false,"requestId":"00000000-0000-0000-0000-000000000003"}')->>'duplicate' <> 'true' then raise exception 'replayed command issued'; end if;
  if public.rpg_parent_control('bed-schedule','{"on":true,"warn":true,"school":1260,"weekend":1290,"wake":390,"days":"sat-sun","requestId":"00000000-0000-0000-0000-000000000004"}')->>'ok' <> 'true' then raise exception 'cannot set schedule'; end if;
end $$;
reset role;
set role anon;
do $$ declare response jsonb; begin
  response := public.rpg_tablet_control('sync',jsonb_build_object('secret',repeat('a',64)));
  if response->'snapshot'->'family'->>'locked' is distinct from 'true' then raise exception 'family lock not delivered: %',response; end if;
  perform set_config('test.applied',response->'snapshot'->>'revision',false);
  response := public.rpg_tablet_control('sync',jsonb_build_object('secret',repeat('b',64)));
  if response->'snapshot'->'family'->>'locked' is distinct from 'true' then raise exception 'second tablet missed lock'; end if;
end $$;
select pg_sleep(1.2);
do $$ declare response jsonb; begin
  response := public.rpg_tablet_control('sync',jsonb_build_object('secret',repeat('a',64),'ack',current_setting('test.applied')::bigint,'outcome','applied'));
  if response->>'acknowledged' is distinct from current_setting('test.applied') then raise exception 'ack missing: %',response; end if;
end $$;
reset role;
set role authenticated;
set test.parent_uid = '00000000-0000-0000-0000-000000000001';
do $$ begin
  if public.rpg_parent_control('revoke',jsonb_build_object('device',current_setting('test.tablet'),'requestId',gen_random_uuid()))->>'ok' <> 'true' then raise exception 'revocation failed'; end if;
end $$;
reset role;
set role anon;
do $$ begin
  if public.rpg_tablet_control('sync',jsonb_build_object('secret',repeat('a',64)))->>'state' <> 'revoked' then raise exception 'revoked credential accepted'; end if;
end $$;
reset role;
\echo PASS PostgreSQL pairing, replay protection, family isolation, delivery, acknowledgement and revocation
