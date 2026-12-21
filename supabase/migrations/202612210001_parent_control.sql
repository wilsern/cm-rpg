-- Remote controls are isolated from game saves, PeerJS rooms and gameplay packets.
create schema if not exists rpg_parent;
create extension if not exists pgcrypto with schema extensions;
revoke all on schema rpg_parent from public, anon, authenticated;

create sequence rpg_parent.revision;
create table rpg_parent.family (
  owner uuid primary key references auth.users on delete cascade,
  policy jsonb not null default '{}',
  revision bigint not null default 0
);
create table rpg_parent.pairing (
  code text primary key,
  secret_hash bytea not null unique,
  expires_at timestamptz not null
);
create table rpg_parent.device (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references rpg_parent.family on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  secret_hash bytea not null unique,
  policy jsonb not null default '{}',
  revision bigint not null default 0,
  delivered bigint not null default 0,
  applied bigint not null default 0,
  failed bigint not null default 0,
  revoked boolean not null default false,
  seen_at timestamptz,
  status jsonb not null default '{}'
);
create index rpg_device_owner on rpg_parent.device(owner) where not revoked;
create table rpg_parent.command (
  device uuid references rpg_parent.device on delete cascade,
  revision bigint not null,
  kind text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  state text not null default 'pending'
    check (state in ('pending','delivered','applied','failed','expired','superseded')),
  primary key (device, revision)
);
create table rpg_parent.action (
  owner uuid references rpg_parent.family on delete cascade,
  request_id uuid not null,
  operation text not null,
  target uuid,
  revision bigint,
  created_at timestamptz not null default now(),
  primary key (owner, request_id)
);
create table rpg_parent.rate (
  bucket text primary key,
  starts timestamptz not null,
  requests integer not null
);
alter table rpg_parent.family enable row level security;
alter table rpg_parent.pairing enable row level security;
alter table rpg_parent.device enable row level security;
alter table rpg_parent.command enable row level security;
alter table rpg_parent.action enable row level security;
alter table rpg_parent.rate enable row level security;

create function rpg_parent.rate_ok(key text, maximum integer, window_seconds integer)
returns boolean language sql set search_path = '' as $$
  insert into rpg_parent.rate as r (bucket, starts, requests)
  values (key, now(), 1)
  on conflict (bucket) do update set
    starts = case when r.starts + make_interval(secs => window_seconds) <= now() then now() else r.starts end,
    requests = case when r.starts + make_interval(secs => window_seconds) <= now() then 1
                else least(maximum + 1, r.requests + 1) end
  returning requests <= maximum
$$;

create function rpg_parent.flag(p jsonb, k text)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p->k) is distinct from 'boolean' then raise invalid_parameter_value; end if;
  return (p->>k)::boolean;
end $$;

create function rpg_parent.integer_value(p jsonb, k text, low integer, high integer)
returns integer language plpgsql immutable set search_path = '' as $$
declare n integer;
begin
  if jsonb_typeof(p->k) is distinct from 'number' or (p->>k) !~ '^[0-9]{1,5}$'
    then raise invalid_parameter_value; end if;
  n := (p->>k)::integer;
  if n < low or n > high then raise invalid_parameter_value; end if;
  return n;
end $$;

-- Projecting only bounded fields keeps free text, child names and full saves off the server.
create function rpg_parent.clean_status(s jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare key text; counters jsonb := '{}'; score jsonb; counter_limit integer := 1000000;
begin
  foreach key in array array['math','zh','ms','en'] loop
    score := s->'learning'->key;
    if jsonb_typeof(score) = 'array' and jsonb_array_length(score) = 2 then
      counters := counters || jsonb_build_object(key, jsonb_build_array(
        rpg_parent.integer_value(jsonb_build_object('n',score->0),'n',0,counter_limit),
        rpg_parent.integer_value(jsonb_build_object('n',score->1),'n',0,counter_limit)));
    end if;
  end loop;
  return jsonb_build_object(
    'world', case when s->>'world' in ('forest','island','world2') then s->>'world' end,
    'hero', case when s->>'hero' in ('luna','mimi','coco') then s->>'hero' end,
    'playing', rpg_parent.flag(s,'playing'),
    'restriction', case when s->>'restriction' in ('locked','bedtime','playtime') then s->>'restriction' end,
    'level', rpg_parent.integer_value(s,'level',0,9999),
    'xp', rpg_parent.integer_value(s,'xp',0,counter_limit),
    'missions', rpg_parent.integer_value(s,'missions',0,100),
    'pets', rpg_parent.integer_value(s,'pets',0,30),
    'used', rpg_parent.integer_value(s,'used',0,86400),
    'day', case when s->>'day' ~ '^\d{4}-\d{2}-\d{2}$' then s->>'day' end,
    'nextBed', case when s->>'nextBed' ~ '^\d{13}$' then (s->>'nextBed')::bigint end,
    'learning', counters);
exception when invalid_parameter_value then return '{}';
end $$;

create function public.rpg_parent_control(operation text, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  family_row rpg_parent.family;
  paired rpg_parent.pairing;
  device_row rpg_parent.device;
  target_id uuid;
  command_id uuid;
  rev bigint;
  patch jsonb;
  command_expiry timestamptz;
  local_now timestamp := now() at time zone 'Asia/Kuala_Lumpur';
  dawn timestamp;
  start_bed timestamp;
  bedtime jsonb;
  play jsonb;
  local_day date;
  minutes integer;
  device_name text;
  result jsonb;
begin
  if actor is null then return jsonb_build_object('error','Sign in first.'); end if;
  if operation <> 'list' and not rpg_parent.rate_ok('parent:'||actor, 30, 60)
    then return jsonb_build_object('error','Try again in a minute.'); end if;
  insert into rpg_parent.family(owner) values(actor) on conflict do nothing;
  select * into family_row from rpg_parent.family where owner=actor for update;

  if operation = 'list' then
    update rpg_parent.command c set state='expired' from rpg_parent.device d
      where c.device=d.id and d.owner=actor and c.state in ('pending','delivered') and c.expires_at <= now();
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',d.id,'name',d.name,'policy',d.policy,'lastSeen',d.seen_at,'status',d.status,
      'revision',greatest(d.revision,family_row.revision),'applied',d.applied,
      'commands',coalesce((select jsonb_agg(to_jsonb(recent) order by recent.revision desc)
         from (select revision,kind,state,created_at,expires_at from rpg_parent.command
           where device=d.id order by revision desc limit 8) recent),'[]'::jsonb)
    ) order by d.name,d.id),'[]'::jsonb) into result from rpg_parent.device d
      where d.owner=actor and not d.revoked;
    return jsonb_build_object('devices',result,'family',family_row.policy,'now',floor(extract(epoch from now())*1000));
  end if;

  if coalesce(payload->>'requestId','') !~ '^[a-f0-9-]{36}$' then raise invalid_parameter_value; end if;
  command_id := (payload->>'requestId')::uuid;
  if exists(select 1 from rpg_parent.action a where a.owner=actor and a.request_id=command_id)
    then return jsonb_build_object('ok',true,'duplicate',true); end if;

  if operation = 'pair' then
    if (select count(*) from rpg_parent.device where owner=actor and not revoked) >= 8
      then return jsonb_build_object('error','Remove an unused tablet before pairing another.'); end if;
    device_name := btrim(coalesce(payload->>'name',''));
    if char_length(device_name) not between 1 and 32 then raise invalid_parameter_value; end if;
    delete from rpg_parent.pairing where code=upper(payload->>'code') and expires_at > now() returning * into paired;
    if not found then return jsonb_build_object('error','Pairing code is invalid, used or expired.'); end if;
    insert into rpg_parent.device(owner,name,secret_hash) values(actor,device_name,paired.secret_hash) returning id into target_id;
    insert into rpg_parent.action values(actor,command_id,operation,target_id,null,now());
    return jsonb_build_object('ok',true,'device',target_id);
  end if;

  if payload ? 'device' and payload->>'device' is not null then
    target_id := (payload->>'device')::uuid;
    select * into device_row from rpg_parent.device where id=target_id and owner=actor and not revoked for update;
    if not found then return jsonb_build_object('error','Tablet is unavailable.'); end if;
  end if;
  if operation in ('rename','revoke') then
    if target_id is null then raise invalid_parameter_value; end if;
    if operation = 'rename' then
      device_name := btrim(coalesce(payload->>'name',''));
      if char_length(device_name) not between 1 and 32 then raise invalid_parameter_value; end if;
      update rpg_parent.device set name=device_name where id=target_id;
    else
      update rpg_parent.device set revoked=true,status='{}',seen_at=null where id=target_id;
    end if;
    insert into rpg_parent.action values(actor,command_id,operation,target_id,null,now());
    return jsonb_build_object('ok',true);
  end if;

  bedtime := coalesce(family_row.policy->'bed','{"on":true,"school":1260,"weekend":1290,"wake":390,"warn":true,"days":"sat-sun"}');
  play := coalesce(family_row.policy->'play','{"weekday":0,"weekend":0,"reset":0}');
  local_day := (local_now - make_interval(mins => (play->>'reset')::integer))::date;
  dawn := local_now::date + make_interval(mins => (bedtime->>'wake')::integer);
  if dawn <= local_now then dawn := dawn + interval '1 day'; end if;
  start_bed := dawn::date - interval '1 day' + make_interval(mins =>
    (bedtime->>case when extract(dow from dawn)::integer in
      (case when bedtime->>'days'='fri-sat' then 5 else 0 end, 6) then 'weekend' else 'school' end)::integer);

  case operation
    when 'lock' then patch := jsonb_build_object('locked',rpg_parent.flag(payload,'on'));
    when 'sleep' then
      command_expiry := dawn at time zone 'Asia/Kuala_Lumpur';
      patch := jsonb_build_object('sleepUntil',floor(extract(epoch from command_expiry)*1000));
    when 'end-sleep' then patch := '{"sleepUntil":0}';
    when 'bed-extra' then
      minutes := rpg_parent.integer_value(payload,'minutes',1,120);
      command_expiry := dawn at time zone 'Asia/Kuala_Lumpur';
      patch := jsonb_build_object('bedUntil',floor(extract(epoch from (least(dawn, greatest(local_now,start_bed) + make_interval(mins => minutes)) at time zone 'Asia/Kuala_Lumpur'))*1000));
    when 'bed-skip' then
      command_expiry := dawn at time zone 'Asia/Kuala_Lumpur';
      patch := jsonb_build_object('bedUntil',floor(extract(epoch from command_expiry)*1000));
    when 'play-extra' then
      minutes := rpg_parent.integer_value(payload,'minutes',1,120);
      command_expiry := (local_day + interval '1 day' + make_interval(mins=>(play->>'reset')::integer)) at time zone 'Asia/Kuala_Lumpur';
      patch := jsonb_build_object('playDay',local_day,'playExtra',minutes);
    when 'bed-schedule' then
      if target_id is not null or coalesce(payload->>'days','') not in ('sat-sun','fri-sat') then raise invalid_parameter_value; end if;
      patch := jsonb_build_object('bed',jsonb_build_object(
        'on',rpg_parent.flag(payload,'on'),'warn',rpg_parent.flag(payload,'warn'),
        'days',payload->>'days','school',rpg_parent.integer_value(payload,'school',1140,1439),
        'weekend',rpg_parent.integer_value(payload,'weekend',1140,1439),
        'wake',rpg_parent.integer_value(payload,'wake',0,720)));
    when 'play-policy' then
      if target_id is not null then raise invalid_parameter_value; end if;
      patch := jsonb_build_object('play',jsonb_build_object('weekday',rpg_parent.integer_value(payload,'weekday',0,720),
        'weekend',rpg_parent.integer_value(payload,'weekend',0,720),'reset',rpg_parent.integer_value(payload,'reset',0,1439)),
        'playExtra',0,'playDay',null);
    when 'learning' then
      if not (rpg_parent.flag(payload,'math') or rpg_parent.flag(payload,'en') or rpg_parent.flag(payload,'ms') or rpg_parent.flag(payload,'zh'))
        or rpg_parent.integer_value(payload,'max',10,100) not in (10,20,50,100)
        or rpg_parent.integer_value(payload,'time',0,30) not in (0,10,15,20,30) then raise invalid_parameter_value; end if;
      patch := jsonb_build_object('learning',jsonb_build_object('subj',
        jsonb_build_object('math',rpg_parent.flag(payload,'math'),'en',rpg_parent.flag(payload,'en'),
          'ms',rpg_parent.flag(payload,'ms'),'zh',rpg_parent.flag(payload,'zh')),
        'read',rpg_parent.flag(payload,'read'),'rotate',rpg_parent.flag(payload,'rotate'),
        'max',(payload->>'max')::integer,'time',(payload->>'time')::integer));
    when 'world2' then patch := jsonb_build_object('world2RunAway',rpg_parent.flag(payload,'on'));
    else return jsonb_build_object('error','Unknown control.');
  end case;
  rev := nextval('rpg_parent.revision');
  if target_id is null then
    update rpg_parent.family set policy=policy||patch,revision=rev where owner=actor;
  else
    update rpg_parent.device set policy=policy||patch,revision=rev where id=target_id;
  end if;
  insert into rpg_parent.command(device,revision,kind,expires_at)
    select id, rev, operation, command_expiry from rpg_parent.device
      where owner=actor and not revoked and (target_id is null or id=target_id);
  insert into rpg_parent.action values(actor,command_id,operation,target_id,rev,now());
  return jsonb_build_object('ok',true,'revision',rev);
exception when invalid_parameter_value or invalid_text_representation or numeric_value_out_of_range then
  return jsonb_build_object('error','Check the supplied settings.');
end $$;

create function public.rpg_tablet_control(operation text, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  credential_hash bytea;
  pairing_code text;
  tablet rpg_parent.device;
  family_row rpg_parent.family;
  next_revision bigint;
  ack bigint;
  outcome text;
  snapshot jsonb;
  server_now bigint := floor(extract(epoch from now())*1000);
begin
  if coalesce(payload->>'secret','') !~ '^[a-f0-9]{64}$'
    then return jsonb_build_object('error','Invalid device credential.'); end if;
  credential_hash := extensions.digest(payload->>'secret','sha256');

  if operation = 'pair' then
    if not rpg_parent.rate_ok('pair:global', 30, 60)
      then return jsonb_build_object('error','Pairing is busy. Try again in a minute.'); end if;
    delete from rpg_parent.pairing where expires_at <= now();
    if exists(select 1 from rpg_parent.device d where d.secret_hash=credential_hash)
      then return jsonb_build_object('error','Device credential is already registered.'); end if;
    pairing_code := upper(encode(extensions.gen_random_bytes(8),'hex'));
    insert into rpg_parent.pairing values(pairing_code,credential_hash,now()+interval '5 minutes')
      on conflict (secret_hash) do update set code=excluded.code,expires_at=excluded.expires_at;
    return jsonb_build_object('code',pairing_code,'expiresAt',server_now+300000);
  end if;

  if operation <> 'sync' then return jsonb_build_object('error','Unknown tablet operation.'); end if;
  select * into tablet from rpg_parent.device d where d.secret_hash=credential_hash for update;
  if not found then
    return jsonb_build_object('state',case when exists(select 1 from rpg_parent.pairing p
      where p.secret_hash=credential_hash and expires_at>now()) then 'waiting' else 'unknown' end);
  end if;
  if tablet.revoked then return jsonb_build_object('state','revoked'); end if;
  if tablet.seen_at > now()-interval '1 second' then return jsonb_build_object('state','busy'); end if;
  select * into family_row from rpg_parent.family where owner=tablet.owner;
  next_revision := greatest(tablet.revision,family_row.revision);
  if coalesce(payload->>'ack','') ~ '^[0-9]{1,15}$' and payload->>'outcome' in ('applied','failed') then
    ack := (payload->>'ack')::bigint;
    outcome := payload->>'outcome';
    if ack <= tablet.delivered then
      if outcome = 'applied' then tablet.applied := greatest(tablet.applied,ack);
      else tablet.failed := greatest(tablet.failed,ack); end if;
      update rpg_parent.command c set state=outcome where c.device=tablet.id and c.revision=ack
        and c.state in ('delivered','failed') and (c.expires_at is null or c.expires_at>now());
    end if;
  end if;
  update rpg_parent.command c set state=case when c.expires_at<=now() then 'expired'
    when c.revision<next_revision then 'superseded' else 'delivered' end
    where c.device=tablet.id and c.revision<=next_revision and c.state in ('pending','delivered');
  update rpg_parent.device set seen_at=now(), delivered=next_revision,
    applied=tablet.applied, failed=tablet.failed, status=rpg_parent.clean_status(coalesce(payload->'status','{}'))
    where id=tablet.id;
  snapshot := jsonb_build_object('family',family_row.policy,'device',tablet.policy,'revision',next_revision);
  return jsonb_build_object('state','paired','id',tablet.id,'name',tablet.name,'now',server_now,
    'snapshot',snapshot,'acknowledged',tablet.applied,'failed',tablet.failed);
end $$;

revoke all on function public.rpg_parent_control(text,jsonb) from public, anon, authenticated;
revoke all on function public.rpg_tablet_control(text,jsonb) from public, anon, authenticated;
grant execute on function public.rpg_parent_control(text,jsonb) to authenticated;
grant execute on function public.rpg_tablet_control(text,jsonb) to anon;
