# PR #10 — account API security review

**Reviewed:** 2027-01-02  
**Pull request:** [#10](https://github.com/AnandBinuArjun/cybersaathi/pull/10)  
**Review scope:** proposed web account client, privacy-mode enforcement, SQL migration and transactional SQL test.

## Decision

**Do not merge or enable hosted account functionality yet.** The code is designed around a local-first web beta and a narrow authenticated PostgREST RPC. The proposed SQL and its test are useful review artefacts, but they do not prove the target Supabase project has been configured correctly or that real authentication/email flows work.

This is a static code review, not a live database penetration test.

## Positive design properties observed

- The browser client uses the Supabase publishable/anon key path; no service-role secret is intended for the browser.
- The web account client maps a small allowlist of routes to named RPC actions instead of exposing arbitrary table access.
- The account client requires a session and checks the local privacy mode before cloud-sync operations.
- The SQL wrapper is security-invoker and intended to be the only PostgREST-visible function; the internal account routine is security-definer with an empty search path.
- The proposed function owner is a no-login, no-inherit, no-bypass-RLS role. The SQL grants that role narrowly scoped table privileges and owner-filtered transfer policies.
- The SQL test checks direct table access, anonymous RPC execution, two synthetic identities, export and deletion inside a transaction.
- Analysis API calls are disabled when the Supabase account backend is selected, keeping the hosted account path separate from remote analysis.

## Required verification before merge/enablement

### P0 — database execution and permissions

1. Rehearse bootstrap.sql and account_api.sql against a disposable Supabase project matching the intended production version and extensions.
2. Run test_account_api.sql in that project and retain the exact output.
3. Inspect pg_roles, function owners, grants, policies and RLS flags after migration. Confirm cs_transfer_api is NOLOGIN, NOINHERIT, NOBYPASSRLS; authenticated users have no direct table privileges; anon has no RPC execution; and the security-definer function owner cannot bypass RLS.
4. Verify the wrapper and internal function have no unintended PUBLIC execute grants after creation and that only the intended authenticated RPC is exposed through PostgREST.
5. Test with two real disposable Supabase accounts and separate sessions: push, pull, remove, export, report, counts and erase. Attempt cross-account reads, deletes and forged object IDs.
6. Test concurrent pushes and quota boundaries. Confirm retries cannot create duplicate or unbounded objects.
7. Confirm the monthly report tag cannot be used to retrieve account identity and that category counts reveal only categories meeting the threshold.
8. Verify migration rollback and recovery from a failed/partial migration. Do not run on production as a test.

### P0 — authentication and email

1. Verify signup, email confirmation, password reset and recovery redirect URLs using approved staging recipients.
2. Confirm email provider configuration, rate limits, deliverability and abuse controls.
3. Confirm identity deletion requirements and whether app-data deletion must also close the Supabase Auth identity. The current UI/docs say the sign-in identity remains.
4. Verify expired/revoked sessions and account deletion behaviour.

### P1 — client and privacy behaviour

1. Verify every account operation is blocked in PRIVATE mode and only allowed after explicit BALANCED opt-in, except user-requested export/deletion.
2. Verify the local-only build cannot initialise Supabase or issue network calls.
3. Verify no plaintext assessment, transfer key, access token or personal message is sent to the RPC or written to logs.
4. Verify malformed and oversized payloads are rejected by both client and server.
5. Verify the transfer key is never stored with the ciphertext and recovery guidance makes the loss consequence clear.

## Documentation consistency item

The database setup document's original paragraph refers to a separate runtime role and session-pooler connection, while the new account API section describes a PostgREST invoker wrapper and an internal no-login security-definer owner role. Clarify that architecture so operators do not create an unnecessary or overprivileged direct database connection.

## Evidence still missing

- Live staging migration result.
- Actual catalog/grant/RLS inspection output.
- Two-account tests using real Supabase sessions.
- Email confirmation and password recovery evidence.
- Backup/restore and rollback rehearsal.
- Independent security review of the deployed configuration.

Until these exist, PR #10 should remain unmerged and hosted accounts should remain disabled for public users.
