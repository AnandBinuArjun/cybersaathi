# Supabase database setup

Use [bootstrap.sql](bootstrap.sql) only for a new installation with no existing CyberSaathi schema. This snapshot wraps the PostgreSQL output from Alembic through revision `b194ac810612` in an isolated schema. Review it against the migration history before applying. The install deliberately fails if the schema exists. Subsequent upgrades should use Alembic with the same schema search path.

The expected result is 23 tables with row security enabled, including the migration marker. Leave the schema outside the Data API and keep the browser roles unprivileged. The initial configuration is closed. It does not provide a login for the application server.

Before enabling authenticated traffic, configure a separate runtime role with scoped policies and a session pooler connection. Test isolation using two disposable accounts, including exports and deletion. Do not use the owner role, an administrative key or a shared public schema as a shortcut. Keep database credentials only in server secrets. The public guidance service must remain independent of database credentials.

## Optional account API for the web beta

The proposed [account migration](account_api.sql) and [transactional test](test_account_api.sql) are separate from bootstrap. They are not applied by deploying the website. Keep the public web app local-only until the migration has been authorized, reviewed and tested.

The hosted web path uses Supabase Auth and a single PostgREST function. The Render guidance service has no database credentials. The public wrapper runs with caller privileges. A private routine uses a non-login role with row security enforced for transfer ownership. Authenticated users have schema usage and function execution only. No browser table permissions are required. Community votes are deduplicated by a monthly account tag. Only signed-in users can retrieve category totals, and categories below five votes are omitted.

1. Run the proposed migration inside the test transaction immediately after BEGIN, then verify rollback. The test switches between two generated JWT claim sets. It does not create identities or send emails.
2. After successful rehearsal, apply the migration once, rerun the transaction test, and review the Supabase security advisors and role grants.
3. Use a staging build with NEXT_PUBLIC_ACCOUNT_BACKEND set to supabase, NEXT_PUBLIC_LOCAL_ONLY set to 0, and the project URL and publishable key in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Never supply a secret key. Leave NEXT_PUBLIC_API_URL unset.
4. Test two disposable sign-ins, manual encrypted transfers, wrong-key rejection, cross-account isolation, export and deletion. Deleting app records retains the sign-in identity. Verify email delivery and password recovery separately with approved recipients before public registration.
5. Disable the web integration by setting NEXT_PUBLIC_LOCAL_ONLY to 1 and rebuilding. To suspend database access during an incident, revoke authenticated execution of both account functions. Do not drop stored records during rollback.

The development tests use mocked sessions. Passing them does not demonstrate live database isolation or mail delivery.
