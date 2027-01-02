# Supabase security baseline

**Checked:** 2027-01-02  
**Scope:** connected CyberSaathi Supabase project; read-only catalog inspection plus one function-privilege hardening change.

## Finding and remediation

The Supabase security checks reported that `public.rls_auto_enable()` was a `SECURITY DEFINER` event-trigger function with `EXECUTE` granted to `PUBLIC`, `anon`, `authenticated` and `service_role`.

The function is attached to the enabled `ensure_rls` `ddl_command_end` event trigger. Its definition only enables row-level security on newly created tables in the `public` schema. It is owned by `postgres` and uses a restricted `pg_catalog, pg_temp` search path.

**Remediation applied:** revoked `EXECUTE` from `PUBLIC`, `anon`, `authenticated` and `service_role`. The function owner (`postgres`) retains execution permission so the event trigger can continue to operate.

## Verification

A follow-up catalog query confirmed:

- `ensure_rls` event trigger remains enabled.
- `anon_can_execute = false`.
- `authenticated_can_execute = false`.
- `service_role_can_execute = false`.
- `postgres_can_execute = true`.
- A transactional probe table created in `public` automatically had RLS enabled (`relrowsecurity = true`); the transaction was rolled back.
- Supabase security checks at warning severity returned no findings after the change.

## Database exposure baseline

- The `cybersaathi` schema contains 23 tables and all were reported with RLS enabled.
- Catalog inspection of table grants showed only `postgres` as a grantee for those tables; no direct table grants to `anon`, `authenticated` or `service_role` were observed.
- The schema's RLS-enabled tables currently have no policies in the baseline. With no direct grants to API roles, they are not directly available through those roles. Add only narrowly scoped policies if a future feature explicitly requires direct table access.

## Limitations

This check does not prove the proposed PR #10 account RPC is deployed or safe. It does not validate live two-account isolation, authentication email delivery, restore/rollback, or a full penetration test. Those remain release gates in [PR10_SECURITY_REVIEW.md](PR10_SECURITY_REVIEW.md).
