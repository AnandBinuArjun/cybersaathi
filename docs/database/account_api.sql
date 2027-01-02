-- CyberSaathi hosted account API. Apply only after bootstrap.sql on an isolated staging database.
-- This migration is atomic: any failure rolls back the role, policies, tables and functions.
-- The private cybersaathi schema must NOT be added to PostgREST's exposed schemas.
BEGIN;

DO $preflight$
BEGIN
  IF to_regclass('cybersaathi.report_key') IS NOT NULL
     OR to_regprocedure('cybersaathi.account_action(text,jsonb)') IS NOT NULL
     OR to_regprocedure('public.cs_account(text,jsonb)') IS NOT NULL
     OR EXISTS (SELECT 1 FROM pg_roles WHERE rolname='cs_transfer_api') THEN
    RAISE EXCEPTION 'CyberSaathi account API objects already exist; inspect state before applying';
  END IF;
END
$preflight$;

CREATE ROLE cs_transfer_api NOLOGIN NOINHERIT NOBYPASSRLS;
-- Allow the managed postgres operator to assign ownership to this constrained role.
GRANT cs_transfer_api TO postgres;
GRANT USAGE ON SCHEMA cybersaathi TO cs_transfer_api;
GRANT SELECT, INSERT, DELETE ON TABLE cybersaathi.encrypted_assessments TO cs_transfer_api;

-- Prevent replayed pushes from creating duplicate copies for one account/object.
CREATE UNIQUE INDEX ux_cs_transfer_owner_object
  ON cybersaathi.encrypted_assessments(owner_id, client_object_id)
  WHERE client_object_id IS NOT NULL;

CREATE POLICY cs_own_transfers ON cybersaathi.encrypted_assessments
  FOR ALL TO cs_transfer_api
  USING (
    owner_id = (SELECT coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub'
    ))
    AND encryption_format_version = 'transfer-v1'
  )
  WITH CHECK (
    owner_id = (SELECT coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub'
    ))
    AND encryption_format_version = 'transfer-v1'
  );

-- Random per-install pepper prevents monthly report tags from exposing account identifiers.
CREATE TABLE cybersaathi.report_key (
  singleton boolean PRIMARY KEY CHECK (singleton),
  salt uuid NOT NULL
);
INSERT INTO cybersaathi.report_key(singleton, salt) VALUES (true, gen_random_uuid());
ALTER TABLE cybersaathi.report_key ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE cybersaathi.report_key FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE cybersaathi.report_key TO cs_transfer_api;
CREATE POLICY cs_read_key ON cybersaathi.report_key
  FOR SELECT TO cs_transfer_api USING (true);

GRANT SELECT, INSERT, DELETE ON TABLE cybersaathi.community_contributions TO cs_transfer_api;
CREATE POLICY cs_counts ON cybersaathi.community_contributions
  FOR ALL TO cs_transfer_api USING (true) WITH CHECK (true);

-- This routine is INVOKER. It is reached only through the constrained SECURITY DEFINER
-- wrapper below, whose owner is cs_transfer_api (NOLOGIN, NOINHERIT, NOBYPASSRLS).
CREATE FUNCTION cybersaathi.account_action(action text, payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  claims jsonb := coalesce(
    nullif(current_setting('request.jwt.claim', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')
  )::jsonb;
  uid_text text := coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    claims->>'sub'
  );
  period text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  topic text := payload->>'category';
  topics text[] := ARRAY['banking','jobs','impersonation','investments','delivery'];
  tag text;
  rows_json jsonb;
  votes jsonb;
  oid_text text := payload->>'client_object_id';
  cipher text := payload->>'encrypted_payload';
BEGIN
  IF uid_text IS NULL
     OR (claims->>'role') IS DISTINCT FROM 'authenticated'
     OR coalesce((claims->>'is_anonymous')::boolean, false) THEN
    RAISE insufficient_privilege;
  END IF;
  IF jsonb_typeof(payload) IS DISTINCT FROM 'object' THEN
    RAISE invalid_parameter_value;
  END IF;

  -- Serialise quota checks and writes for this account.
  PERFORM pg_advisory_xact_lock(hashtextextended(uid_text, 0));

  IF action = 'push' THEN
    IF oid_text IS NULL
       OR oid_text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
       OR cipher IS NULL
       OR octet_length(cipher) NOT BETWEEN 22 AND 262144
       OR cipher !~ '^[A-Za-z0-9_-]+$'
       OR coalesce(payload->>'iv_b64','') !~ '^[A-Za-z0-9_-]{16}$'
       OR payload->>'aad_b64' IS DISTINCT FROM
          translate(encode(convert_to('cybersaathi:sync:' || oid_text,'UTF8'),'base64'), E'+/=\n', '-_')
       OR payload->>'encryption_format_version' IS DISTINCT FROM 'transfer-v1'
    THEN
      RAISE invalid_parameter_value;
    END IF;

    IF (
      SELECT count(*) >= 50
        OR coalesce(sum(ciphertext_size_bytes),0) + octet_length(cipher) > 1048576
      FROM cybersaathi.encrypted_assessments
      WHERE owner_id=uid_text AND encryption_format_version='transfer-v1' AND NOT deleted
    ) THEN
      RAISE EXCEPTION 'Transfer quota reached';
    END IF;

    INSERT INTO cybersaathi.encrypted_assessments
      (id,owner_id,client_object_id,encrypted_payload,iv_b64,aad_b64,encryption_format_version,
       ciphertext_size_bytes,sync_version,deleted,created_at,updated_at)
    VALUES
      (gen_random_uuid()::text,uid_text,oid_text,cipher,payload->>'iv_b64',payload->>'aad_b64',
       'transfer-v1',octet_length(cipher),1,false,now(),now())
    ON CONFLICT (owner_id, client_object_id) WHERE client_object_id IS NOT NULL DO NOTHING;
    RETURN '{"accepted":true}'::jsonb;
  END IF;

  IF action = 'remove' THEN
    DELETE FROM cybersaathi.encrypted_assessments
    WHERE owner_id=uid_text AND id=payload->>'id' AND encryption_format_version='transfer-v1';
    RETURN jsonb_build_object('deleted', found);
  END IF;

  IF action IN ('pull','export') THEN
    SELECT coalesce(jsonb_agg(to_jsonb(e)-'owner_id' ORDER BY created_at,id),'[]'::jsonb)
      INTO rows_json
    FROM cybersaathi.encrypted_assessments e
    WHERE owner_id=uid_text AND encryption_format_version='transfer-v1' AND NOT deleted;
    IF action = 'pull' THEN
      RETURN jsonb_build_object('objects',rows_json,'next_cursor',null);
    END IF;
  END IF;

  IF action IN ('report','counts','export','erase') THEN
    SELECT encode(sha256(convert_to(salt::text || ':' || period || ':' || uid_text,'UTF8')),'hex')
      INTO STRICT tag
    FROM cybersaathi.report_key;

    DELETE FROM cybersaathi.community_contributions WHERE month < period;

    IF action = 'report' THEN
      IF topic IS NULL OR NOT (topic=ANY(topics)) THEN
        RAISE invalid_parameter_value;
      END IF;
      INSERT INTO cybersaathi.community_contributions(month,category,contributor)
      VALUES(period,topic,tag) ON CONFLICT DO NOTHING;
      RETURN '{"accepted":true}'::jsonb;
    ELSIF action = 'counts' THEN
      SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) INTO votes
      FROM (
        SELECT category,count(*) AS count
        FROM cybersaathi.community_contributions
        WHERE month=period
        GROUP BY category
        HAVING count(*)>=5
        ORDER BY category
      ) c;
      RETURN jsonb_build_object('items',votes,'month',period);
    ELSIF action = 'export' THEN
      SELECT coalesce(jsonb_agg(category),'[]'::jsonb) INTO votes
      FROM cybersaathi.community_contributions
      WHERE month=period AND contributor=tag;
      RETURN jsonb_build_object('transfers',rows_json,'month',period,'reports',votes);
    ELSIF action = 'erase' AND payload->>'confirmation' = 'DELETE_APP_DATA' THEN
      DELETE FROM cybersaathi.community_contributions
      WHERE month=period AND contributor=tag;
      DELETE FROM cybersaathi.encrypted_assessments
      WHERE owner_id=uid_text AND encryption_format_version='transfer-v1';
      RETURN '{"deleted":true,"identity_deleted":false}'::jsonb;
    END IF;
  END IF;

  RAISE invalid_parameter_value;
END
$$;

-- Give the internal function to the non-login, non-bypass owner. It remains unavailable
-- to authenticated clients because that role receives neither schema USAGE nor EXECUTE.
GRANT CREATE ON SCHEMA cybersaathi TO cs_transfer_api;
ALTER FUNCTION cybersaathi.account_action(text,jsonb) OWNER TO cs_transfer_api;
REVOKE CREATE ON SCHEMA cybersaathi FROM cs_transfer_api;
REVOKE ALL ON FUNCTION cybersaathi.account_action(text,jsonb)
  FROM PUBLIC, anon, authenticated, service_role;

-- The only PostgREST-facing RPC runs with the same constrained owner role.
GRANT CREATE ON SCHEMA public TO cs_transfer_api;
CREATE FUNCTION public.cs_account(action text, payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$ SELECT cybersaathi.account_action(action,payload) $$;
ALTER FUNCTION public.cs_account(text,jsonb) OWNER TO cs_transfer_api;
REVOKE CREATE ON SCHEMA public FROM cs_transfer_api;
REVOKE ALL ON FUNCTION public.cs_account(text,jsonb)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cs_account(text,jsonb) TO authenticated;

-- Refresh PostgREST's schema cache so the new public RPC is discoverable after commit.
NOTIFY pgrst, 'reload schema';

COMMIT;
