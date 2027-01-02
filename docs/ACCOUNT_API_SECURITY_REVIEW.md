# Account API security review

**Reviewed:** 2027-01-02  
**Pull request:** [#35](https://github.com/AnandBinuArjun/cybersaathi/pull/35)  
**Review scope:** proposed web account client, privacy-mode enforcement, SQL migration and transactional SQL test.

## Decision

**PR #35 is merged as feature-flagged code; do not enable hosted account functionality until a real Supabase Auth/PostgREST rehearsal and two-account isolation test are complete.** The SQL is tested in CI against PostgreSQL for syntax, role boundaries, RLS, cross-account isolation, idempotency, export and deletion. That is not equivalent to a Supabase Auth integration test.

## Revised database security architecture

- The only intended PostgREST-facing function is `public.cs_account(text,jsonb)`.
- The wrapper is SECURITY DEFINER but owned by a dedicated `cs_transfer_api` role with NOLOGIN, NOINHERIT and NOBYPASSRLS.
- The wrapper calls an internal SECURITY INVOKER function in the unexposed `cybersaathi` schema.
- The internal role has narrowly scoped table grants and role-specific RLS policies. It reads PostgREST's trusted transaction-local JWT claims directly, so it does not need USAGE or EXECUTE privileges on Supabase's protected `auth` schema.
- Authenticated users receive EXECUTE only on the public wrapper. They do not receive USAGE on `cybersaathi`, direct table grants, or EXECUTE on the internal function.
- The function body uses an empty search path and fully qualified application objects; ownership checks in RLS use the same PostgREST JWT subject setting as `auth.uid()`.
- A unique owner/object index and conflict-safe insert make repeated pushes idempotent.
- Account deletion is scoped to the transfer-v1 objects and the caller's anonymous community contribution tag; it does not erase unrelated application records.
- The wrapper rejects missing subjects and anonymous Auth identities.
- The web build fails closed to local-only when no valid API URL or complete Supabase account configuration is supplied. A Supabase backend flag without its URL and publishable key does not enable cloud features.
- Supabase browser sessions use PKCE; password recovery and confirmation redirect handling are included but still require live email tests.

## Automated verification

The repository workflow `.github/workflows/account-db-security.yml` provisions a disposable PostgreSQL 17 container, creates test-only API roles and JWT claim settings, applies the schema bootstrap and account API SQL, and runs transactional authorization tests. PR #35 is merged to `main` as `8e3de66bf8151a110cb3d9d0b3e6966d81822e60`; the required GitHub Actions checks passed on the merge commit. The workflow covers:

- direct table/schema/internal-function access is denied to `authenticated`;
- only the intended RPC is executable by authenticated users;
- the RPC owner is non-login, non-inheriting and cannot bypass RLS;
- anonymous tokens and missing subjects are rejected;
- user B cannot read, export or delete user A's records;
- duplicate pushes do not create duplicate records;
- export and user-scoped deletion behave as expected.

CI does not verify actual Supabase Auth JWT issuance, SMTP delivery, production PostgREST exposed-schema settings, or real two-account isolation.

## Required verification before enablement

### P0 — database and identity

1. Rehearse `bootstrap.sql` and `account_api.sql` against an isolated Supabase project matching the production version and extensions.
2. Run `test_account_api.sql` in that environment and retain the exact output.
3. Inspect `pg_roles`, function owners, grants, policies and RLS flags after migration.
4. Confirm `cybersaathi` is not in the PostgREST exposed schemas and only `public.cs_account` is callable by authenticated users.
5. Test with two real disposable Supabase accounts and separate sessions: push, pull, remove, export and erase. Attempt cross-account reads, deletes and forged object IDs.
6. Test concurrent pushes and quota boundaries, including retries and oversized payloads.
7. Verify expired/revoked sessions and account deletion semantics.

### P0 — email and recovery

1. Configure an approved SMTP provider and sender domain; Supabase's default email service is development-only and heavily rate-limited.
2. Verify signup confirmation, password reset and redirect URLs with approved test recipients.
3. Verify rate limits, deliverability, recovery links and session invalidation.
4. Confirm whether account deletion should also close the Supabase Auth identity. The current API explicitly leaves the sign-in identity intact.

### P1 — privacy and operations

1. Verify PRIVATE mode blocks all cloud calls and BALANCED mode requires explicit opt-in.
2. Verify the local-only build makes no Supabase/network calls.
3. Verify no plaintext assessment, transfer key, access token or personal message reaches the RPC or logs.
4. Verify malformed and oversized payloads are rejected.
5. Rehearse backup, restore, migration rollback and recovery from a failed/partial deployment.

## Evidence still missing

- A live Supabase staging migration and test run; the production-schema transaction test was rolled back and did not deploy the RPC.
- Actual Supabase Auth sessions for two separate users.
- SMTP confirmation and password recovery delivery.
- Production backup/restore and rollback rehearsal.
- Independent review of deployed Auth and Data API configuration.

The SQL and synthetic-identity test also passed against the live Supabase schema inside a transaction that was rolled back. The staging branch quote available on 2 January 2027 was USD $0.01344/hour, so it was not created under the user's zero-cost constraint. Until a genuinely free isolated environment is available and all P0 evidence is recorded, keep hosted accounts disabled.
