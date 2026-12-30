-- Transactional test with disposable JWT contexts. No identities or email sent.
begin;
set local role authenticated;
do $test$
declare
  a text := gen_random_uuid()::text;
  b text := gen_random_uuid()::text;
  ref text := gen_random_uuid()::text;
  item text;
  sample jsonb;
begin
  if has_table_privilege('authenticated','cybersaathi.encrypted_assessments','SELECT')
     or has_function_privilege('anon','public.cs_account(text,jsonb)','EXECUTE') then
    raise exception 'Unexpected grant';
  end if;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  sample := jsonb_build_object('client_object_id',ref,'encrypted_payload',repeat('X',64),
    'iv_b64',repeat('Y',16),'encryption_format_version','transfer-v1',
    'aad_b64',translate(encode(convert_to('cybersaathi:sync:'||ref,'UTF8'),'base64'),E'+/=\n','-_'));
  perform public.cs_account('push',sample);
  perform public.cs_account('report','{"category":"jobs"}');
  perform public.cs_account('report','{"category":"jobs"}');
  item := public.cs_account('pull')#>>'{objects,0,id}';
  if item is null then raise exception 'Missing fixture'; end if;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  if public.cs_account('pull')->'objects' is distinct from '[]'::jsonb
      or public.cs_account('export')->'reports' is distinct from '[]'::jsonb
      or public.cs_account('remove',jsonb_build_object('id',item))->>'deleted' is distinct from 'false'
    then raise exception 'Isolation failure'; end if;
  perform public.cs_account('erase','{"confirmation":"DELETE_APP_DATA"}');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  if public.cs_account('export')#>>'{transfers,0,id}' is distinct from item
    or public.cs_account('export')->'reports' is distinct from '["jobs"]'::jsonb
    then raise exception 'Export failure'; end if;
  perform public.cs_account('erase','{"confirmation":"DELETE_APP_DATA"}');
  if public.cs_account('export')->'transfers' is distinct from '[]'::jsonb
    or public.cs_account('export')->'reports' is distinct from '[]'::jsonb
    then raise exception 'Deletion failure'; end if;
end
$test$;
rollback;
