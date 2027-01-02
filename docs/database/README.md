# Supabase database setup

Use [bootstrap.sql](bootstrap.sql) only for a new installation with no existing CyberSaathi schema. This snapshot wraps the PostgreSQL output from Alembic through revision `b194ac810612` in an isolated schema. Review it against the Alembic migration history before applying. The install deliberately fails if the schema exists. Subsequent application upgrades should use Alembic with the same schema search path.

The expected result is 23 tables with row security enabled, including the migration marker. Leave the `cybersaathi` schema outside the Data API's exposed schemas and keep browser roles unprivileged. The initial configuration is closed. It does not provide a login for the application server.

## Default privilege lockdown

Run [production-default-privileges.sql](production-default-privileges.sql) on new and existing installations. It removes automatic Data API grants for future tables, sequences and functions created by `postgres`, and removes the default `PUBLIC EXECUTE` grant for future functions. It does not change existing object grants. The connected production project was hardened with these statements on 2 January 2027 and verified with a transactional object-creation probe.

Do not grant broad schema/table privileges to make an advisor warning disappear. Grant only the minimum object privileges required by a reviewed feature, then pair table grants with owner-scoped RLS policies.

## Hosted account API

The optional hosted account RPC is defined in [account_api.sql](account_api.sql). It must be rehearsed only in a disposable staging database first, after the bootstrap schema exists. The SQL is atomic and fails closed if its objects already exist. The internal `cybersaathi` schema must remain unexposed; only `public.cs_account` is the intended PostgREST RPC. The wrapper runs as a dedicated `cs_transfer_api` role that is NOLOGIN, NOINHERIT and NOBYPASSRLS; the internal action function is SECURITY INVOKER. Authenticated users receive no schema usage or execute permission on the internal function.

The test-only [test_support.sql](test_support.sql) creates the Supabase API roles for a disposable PostgreSQL CI container. Tests set the same transaction-local JWT claim settings that PostgREST populates after token validation. Never deploy it to Supabase. [test_account_api.sql](test_account_api.sql) validates grants, the constrained function owner, anonymous-token rejection, two-user isolation, idempotent writes, export and deletion. CI against PostgreSQL is useful integration evidence but does not replace a real Supabase staging test with two actual Auth sessions.

Before enabling authenticated traffic, verify the migration on an isolated Supabase staging project, inspect role/function grants and RLS policies, and test two real disposable Supabase accounts, including push, pull, remove, export and deletion. Verify signup, email confirmation, password reset, session revocation, backup/restore and rollback. Do not use the owner role, an administrative key or a shared public schema as a shortcut. Keep database credentials only in server secrets. The public guidance service must remain independent of database credentials.

## Cost and release policy

Do not create a Supabase branch or project unless its quoted cost is exactly zero and approved. The available development branch quote on 2 January 2027 was USD $0.01344/hour, so no hosted staging branch was created. Keep the account feature disabled until a free, isolated staging environment or equivalent approved test environment is available and the required evidence exists.
