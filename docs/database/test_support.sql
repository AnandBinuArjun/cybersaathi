-- CI-only Postgres roles and JWT GUC setup for account API integration tests.
-- Never deploy this file to a Supabase project.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;

-- PostgREST sets request.jwt.claims (and request.jwt.claim.sub) after JWT validation.
-- The account API reads these trusted transaction-local claims directly, avoiding grants
-- on Supabase's protected auth schema for the constrained function-owner role.
