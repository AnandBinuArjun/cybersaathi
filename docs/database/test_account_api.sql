-- Transactional two-identity authorization test. No real users or emails are created.
-- Run only against a disposable database after test_support.sql, bootstrap.sql and account_api.sql.
BEGIN;
SET LOCAL ROLE authenticated;

DO $test$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ref text := gen_random_uuid()::text;
  item text;
  sample jsonb;
  result jsonb;
BEGIN
  IF EXISTS (
       SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname='cybersaathi' AND c.relname='encrypted_assessments'
         AND has_table_privilege('authenticated',c.oid,'SELECT')
     )
     OR has_function_privilege('anon','public.cs_account(text,jsonb)','EXECUTE')
     OR EXISTS (
       SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
       WHERE n.nspname='cybersaathi' AND p.proname='account_action'
         AND has_function_privilege('authenticated',p.oid,'EXECUTE')
     )
     OR has_schema_privilege('authenticated','cybersaathi','USAGE') THEN
    RAISE EXCEPTION 'Unexpected direct privilege or exposed internal API';
  END IF;

  IF NOT has_function_privilege('authenticated','public.cs_account(text,jsonb)','EXECUTE')
     OR NOT EXISTS (
       SELECT 1 FROM pg_roles
       WHERE rolname='cs_transfer_api' AND NOT rolcanlogin AND NOT rolinherit AND NOT rolbypassrls
     )
     OR NOT EXISTS (
       SELECT 1 FROM pg_proc p
       WHERE p.oid='public.cs_account(text,jsonb)'::regprocedure
         AND p.prosecdef AND pg_get_userbyid(p.proowner)='cs_transfer_api'
     ) THEN
    RAISE EXCEPTION 'Constrained RPC owner or grants are incorrect';
  END IF;

  PERFORM set_config('request.jwt.claims',
    jsonb_build_object('sub',a,'role','authenticated')::text,true);
  sample := jsonb_build_object(
    'client_object_id',ref,
    'encrypted_payload',repeat('X',64),
    'iv_b64',repeat('Y',16),
    'encryption_format_version','transfer-v1',
    'aad_b64',translate(encode(convert_to('cybersaathi:sync:'||ref,'UTF8'),'base64'),E'+/=\n','-_')
  );

  PERFORM public.cs_account('push',sample);
  PERFORM public.cs_account('push',sample);
  PERFORM public.cs_account('report','{"category":"jobs"}');
  PERFORM public.cs_account('report','{"category":"jobs"}');
  result := public.cs_account('pull');
  item := result#>>'{objects,0,id}';
  IF item IS NULL OR jsonb_array_length(result->'objects') <> 1 THEN
    RAISE EXCEPTION 'Push idempotency or pull failed';
  END IF;

  -- Anonymous JWTs and missing subjects must not reach the account data.
  PERFORM set_config('request.jwt.claims',
    jsonb_build_object('sub',a,'role','authenticated','is_anonymous',true)::text,true);
  BEGIN
    PERFORM public.cs_account('pull');
    RAISE EXCEPTION 'Anonymous auth token was accepted';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  PERFORM set_config('request.jwt.claims',
    jsonb_build_object('role','authenticated')::text,true);
  BEGIN
    PERFORM public.cs_account('pull');
    RAISE EXCEPTION 'Missing subject was accepted';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- User B cannot read, export, or delete User A's objects or report tags.
  PERFORM set_config('request.jwt.claims',
    jsonb_build_object('sub',b,'role','authenticated')::text,true);
  IF public.cs_account('pull')->'objects' IS DISTINCT FROM '[]'::jsonb
     OR public.cs_account('export')->'reports' IS DISTINCT FROM '[]'::jsonb
     OR public.cs_account('remove',jsonb_build_object('id',item))->>'deleted' IS DISTINCT FROM 'false' THEN
    RAISE EXCEPTION 'Cross-account isolation failure';
  END IF;
  PERFORM public.cs_account('erase','{"confirmation":"DELETE_APP_DATA"}');

  -- User B's deletion must not affect User A's data.
  PERFORM set_config('request.jwt.claims',
    jsonb_build_object('sub',a,'role','authenticated')::text,true);
  result := public.cs_account('export');
  IF result#>>'{transfers,0,id}' IS DISTINCT FROM item
     OR result->'reports' IS DISTINCT FROM '["jobs"]'::jsonb THEN
    RAISE EXCEPTION 'Cross-account erase or export failure';
  END IF;

  PERFORM public.cs_account('erase','{"confirmation":"DELETE_APP_DATA"}');
  result := public.cs_account('export');
  IF result->'transfers' IS DISTINCT FROM '[]'::jsonb
     OR result->'reports' IS DISTINCT FROM '[]'::jsonb THEN
    RAISE EXCEPTION 'Account data deletion failed';
  END IF;
END
$test$;

ROLLBACK;
