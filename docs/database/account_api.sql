-- Run after bootstrap.sql. Only the invoker wrapper is visible to PostgREST.
create role cs_transfer_api nologin noinherit nobypassrls;
grant cs_transfer_api to postgres;
grant usage on schema auth, cybersaathi to cs_transfer_api;
grant execute on function auth.uid(), auth.jwt() to cs_transfer_api;
grant select, insert, delete on cybersaathi.encrypted_assessments to cs_transfer_api;
create policy cs_own_transfers on cybersaathi.encrypted_assessments
  for all to cs_transfer_api using (owner_id = (select auth.uid())::text and encryption_format_version = 'transfer-v1')
  with check (owner_id = (select auth.uid())::text and encryption_format_version = 'transfer-v1');

-- A random pepper keeps monthly labels separate from account identifiers.
create table cybersaathi.report_key (singleton boolean primary key check (singleton), salt uuid not null);
insert into cybersaathi.report_key values (true, gen_random_uuid());
alter table cybersaathi.report_key enable row level security;
revoke all on cybersaathi.report_key from public, anon, authenticated, service_role;
grant select on cybersaathi.report_key to cs_transfer_api;
create policy cs_read_key on cybersaathi.report_key for select to cs_transfer_api using (true);
grant select, insert, delete on cybersaathi.community_contributions to cs_transfer_api;
create policy cs_counts on cybersaathi.community_contributions for all to cs_transfer_api
  using (true) with check (true);

create function cybersaathi.account_action(action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid_text text := auth.uid()::text;
  period text := to_char(now() at time zone 'UTC', 'YYYY-MM');
  topic text := payload->>'category';
  topics text[] := array['banking','jobs','impersonation','investments','delivery'];
  tag text;
  rows_json jsonb;
  votes jsonb;
  oid_text text := payload->>'client_object_id';
  cipher text := payload->>'encrypted_payload';
begin
  if uid_text is null or (auth.jwt()->>'role') is distinct from 'authenticated'
     or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise insufficient_privilege;
  end if;
  if jsonb_typeof(payload) is distinct from 'object' then raise invalid_parameter_value; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid_text, 0));
  if action = 'push' then
    if oid_text is null or oid_text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
       or cipher is null or length(cipher) not between 22 and 262144 or cipher !~ '^[A-Za-z0-9_-]+$'
       or coalesce(payload->>'iv_b64','') !~ '^[A-Za-z0-9_-]{16}$'
       or payload->>'aad_b64' is distinct from
          translate(encode(convert_to('cybersaathi:sync:' || oid_text,'UTF8'),'base64'), E'+/=\n', '-_')
       or payload->>'encryption_format_version' is distinct from 'transfer-v1'
    then raise invalid_parameter_value; end if;
    if (select count(*) >= 50 or coalesce(sum(ciphertext_size_bytes),0)+length(cipher)>1048576
        from cybersaathi.encrypted_assessments where owner_id=uid_text)
    then raise exception 'Transfer quota reached'; end if;
    insert into cybersaathi.encrypted_assessments
      (id,owner_id,client_object_id,encrypted_payload,iv_b64,aad_b64,encryption_format_version,
       ciphertext_size_bytes,sync_version,deleted,created_at,updated_at)
    values (gen_random_uuid()::text,uid_text,oid_text,cipher,payload->>'iv_b64',payload->>'aad_b64',
      'transfer-v1',length(cipher),1,false,now(),now());
    return '{"accepted":true}';
  end if;
  if action = 'remove' then
    delete from cybersaathi.encrypted_assessments where owner_id=uid_text and id=payload->>'id';
    return jsonb_build_object('deleted', found);
  end if;
  if action in ('pull','export') then
    select coalesce(jsonb_agg(to_jsonb(e)-'owner_id' order by created_at,id),'[]') into rows_json
      from cybersaathi.encrypted_assessments e where owner_id=uid_text and not deleted;
    if action = 'pull' then return jsonb_build_object('objects',rows_json,'next_cursor',null); end if;
  end if;
  if action in ('report','counts','export','erase') then
    select encode(sha256(convert_to(salt::text || ':' || period || ':' || uid_text,'UTF8')),'hex')
      into strict tag from cybersaathi.report_key;
    delete from cybersaathi.community_contributions where month < period;
    if action = 'report' then
      if topic is null or not (topic=any(topics)) then raise invalid_parameter_value; end if;
      insert into cybersaathi.community_contributions(month,category,contributor)
      values(period,topic,tag) on conflict do nothing;
      return '{"accepted":true}';
    elsif action = 'counts' then
      select coalesce(jsonb_agg(to_jsonb(c)),'[]') into votes from
        (select category,count(*) as count from cybersaathi.community_contributions
         where month=period group by category having count(*)>=5 order by category) c;
      return jsonb_build_object('items',votes,'month',period);
    elsif action = 'export' then
      select coalesce(jsonb_agg(category),'[]') into votes from cybersaathi.community_contributions
        where month=period and contributor=tag;
      return jsonb_build_object('transfers',rows_json,'month',period,'reports',votes);
    elsif payload->>'confirmation' = 'DELETE_APP_DATA' then
      delete from cybersaathi.community_contributions where month=period and contributor=tag;
      delete from cybersaathi.encrypted_assessments where owner_id=uid_text;
      return '{"deleted":true,"identity_deleted":false}';
    end if;
  end if;
  raise invalid_parameter_value;
end $$;

revoke all on function cybersaathi.account_action(text,jsonb) from public,anon,authenticated,service_role;
grant create on schema cybersaathi to cs_transfer_api;
alter function cybersaathi.account_action(text,jsonb) owner to cs_transfer_api;
revoke create on schema cybersaathi from cs_transfer_api;
grant usage on schema cybersaathi to authenticated;
grant execute on function cybersaathi.account_action(text,jsonb) to authenticated;

create function public.cs_account(action text, payload jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path = ''
as $$ select cybersaathi.account_action(action,payload) $$;
revoke all on function public.cs_account(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.cs_account(text,jsonb) to authenticated;
