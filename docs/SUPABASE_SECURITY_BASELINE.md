# Supabase security baseline

**Checked:** 2027-01-02  
**Scope:** connected CyberSaathi Supabase project; read-only catalog inspection plus transactional hardening and rollback-only integration tests.

## Project and migration state

- Organization: Cybersaathi, Free plan.
- Project: `awyeivekxzescnbzqjuo`, PostgreSQL 17.12, EU West.
- The application schema is managed by Alembic. `cybersaathi.alembic_version` records `b194ac810612`; 23 tables exist in the private schema. The Supabase MCP migration listing is empty because the project does not use Supabase CLI migration tracking.
- All 23 tables in `cybersaathi` have RLS enabled.
- The `cybersaathi` schema has no USAGE grants for `anon`, `authenticated` or `service_role`; no direct table grants to those roles were observed.

## Existing function hardening

The Supabase security checks identified `public.rls_auto_enable()` as a SECURITY DEFINER event-trigger function. It is owned by `postgres`, uses a restricted `pg_catalog, pg_temp` search path, and is called by the enabled `ensure_rls` `ddl_command_end` event trigger.

**Remediation applied:** revoked EXECUTE from `PUBLIC`, `anon`, `authenticated` and `service_role`. The function owner retains execution permission.

A transactional probe confirmed the event trigger still enables RLS on new public tables. The probe was rolled back.

## Default privilege lockdown

The connected project previously had default privileges that granted future `public` tables, sequences and functions to Data API roles, and future functions to `PUBLIC`.

**Remediation applied on 2 January 2027:** `docs/database/production-default-privileges.sql` revokes automatic table, sequence and function grants from `anon`, `authenticated` and `service_role` for future objects created by `postgres`, and revokes default function EXECUTE from `PUBLIC`.

**Verification:** a transaction created a public table, sequence and function. The table had RLS enabled automatically; none of the three API roles had table, sequence or function privileges. The transaction was rolled back, and all probe objects were confirmed absent.

This affects future objects only. Existing object grants must be inspected separately.

## Optional account API

PR #35 proposes one PostgREST-facing function: `public.cs_account(text,jsonb)`. Its SECURITY DEFINER owner is the dedicated `cs_transfer_api` role with NOLOGIN, NOINHERIT and NOBYPASSRLS. The internal `cybersaathi.account_action` function is SECURITY INVOKER. Authenticated clients receive no USAGE on the private schema and no EXECUTE on the internal function.

The SQL reads PostgREST's trusted transaction-local JWT claim settings; it does not grant the constrained role access to Supabase's protected `auth` schema. Table permissions are narrow and paired with role-specific RLS policies. Pushes are idempotent.

The account SQL and two-synthetic-identity authorization test passed in a single explicit transaction against the connected Supabase database; the transaction was rolled back. No account role, policy, table, index or function was persisted. A PostgreSQL 17 CI workflow also passed on the source branch.

**This is not a production deployment or full Supabase Auth integration test.** It does not establish that a real JWT from Auth can call the RPC through PostgREST, that two real accounts are isolated, or that email delivery works.

## Current advisor status

The Supabase warning/critical security issue query returned no findings. Twenty-three informational `RLS enabled no policy` notices remain on the private schema. They are intentional closed-by-default tables; do not add permissive policies merely to silence informational lints.

## Remaining release gates

- Rehearse the account migration in an isolated staging environment.
- Confirm `cybersaathi` is not in PostgREST's exposed schemas; only `public.cs_account` should be exposed.
- Verify two real Supabase Auth accounts and cross-account denial through the actual Data API.
- Configure an approved SMTP provider and test signup confirmation, password reset and recovery.
- Test expired/revoked sessions, backup/restore, migration rollback and incident recovery.
- Keep hosted accounts disabled until these checks are evidenced.

The available Supabase branch quote was USD $0.01344/hour. No staging branch was created because it is not zero cost.
