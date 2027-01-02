# Project audit — production readiness

**Audit date:** 2027-01-02  
**Repository:** [AnandBinuArjun/cybersaathi](https://github.com/AnandBinuArjun/cybersaathi)  
**Branch reviewed:** `main`

## Executive assessment

**Current classification: technically validated beta candidate; not approved for full public production launch.**

The repository already contains substantial web, Android, extension, API, privacy and test infrastructure. The remaining risk is not primarily a lack of features; it is proving that account-linked services, database access, device behaviour and operational recovery are safe under real conditions.

## Verified findings

| Area | Finding | Shipping impact |
| --- | --- | --- |
| Product scope | README documents web/PWA, Android, Chromium extension and FastAPI capabilities. | Existing features need qualification, not wholesale rebuilding. |
| Release queue | `TASKS.md` still lists Android contrast/small-screen fixes, staging two-account tests, identity closure/retention, hardware checks, language review, consented detection evaluation and restore/rollback. | Open release work. |
| Database | `docs/database/README.md` says the initial schema is closed, browser roles are unprivileged, and authenticated traffic requires a separate scoped runtime role and two-account isolation tests. | **P0** before enabling authenticated traffic. |
| PR #35 | PR #35 adds optional encrypted transfers/export/deletion and community/localization changes. The feature-flagged implementation is merged in PR #35. It remains disabled in production; SQL role/RLS tests pass in PostgreSQL CI and a rollback-only production-schema transaction, but real Supabase Auth/PostgREST and SMTP tests remain outstanding. | Code is merged; do not enable cloud features until these checks pass. |
| Security CI | PR #11 removes the failure-swallowing behaviour. The security workflow now fails closed; npm audit and pip-audit both report zero known vulnerabilities after PR #32. | **P0**: resolve the reported dependency advisories; do not weaken the gate. |
| Consumer validation | `docs/CONSUMER_TESTS.md` explicitly says no participant study has been conducted by CI. | Do not claim user validation. |
| Detection evidence | The consumer protocol describes author-labelled synthetic sets and explicitly warns they are not population accuracy. | Publish no real-world accuracy claim from these results. |
| Android qualification | The consumer protocol calls for Android 8/current/low-memory device testing, accessibility, offline, notification, OCR and vault migration checks. | Real-device evidence remains necessary. |
| Release process | README identifies Android `0.5.0-rc.2`; no production release approval is established by this audit. | Release candidate must remain distinct from production. |

## Additional live checks (2027-01-02)

- Dependabot configuration is merged to `main` for npm, pip, Docker and GitHub Actions.
- The consolidated dependency release candidate was merged to `main` as PR #32 at `d9c9fa55d1b3a6f8062920c9d2acb92393e1977a`.
- On the final PR #32 head, frontend CI, backend CI, E2E CI, browser extension CI, container smoke, strict npm and Python dependency audits, Android lint/unit/APK/AAB build, and Android emulator instrumentation on API 33 and 36 all passed.
- npm audit and pip-audit both reported zero known vulnerabilities after remediation. The backend suite passed 34 tests.
- The public API test was changed to assert observable HTTP behaviour rather than FastAPI's internal route representation.
- The connected Supabase project uses the application's Alembic migration history: `cybersaathi.alembic_version` records `b194ac810612`, and the schema contains 23 tables. Supabase's own `list_migrations` API is empty because this project is not using Supabase CLI migration tracking; this is not evidence of missing schema migrations.
- Supabase reports 23 informational RLS-enabled/no-policy notices in the private `cybersaathi` schema. All 23 tables have RLS enabled, and `anon`, `authenticated` and `service_role` have no schema USAGE or direct table grants. Keep this schema closed unless a reviewed API explicitly requires access.
- The `public.rls_auto_enable()` event-trigger function's EXECUTE privilege is restricted to the database owner; a transactional probe confirmed the event trigger still enables RLS on newly created public tables.
- Default privileges for future `public` tables, sequences and functions were hardened: no automatic API-role grants and no default `PUBLIC EXECUTE`. A transactional table/sequence/function probe confirmed zero grants for `anon`, `authenticated` and `service_role`, RLS auto-enabled, and all probe objects were rolled back.
- The account API SQL and synthetic two-identity authorization tests passed inside one explicit transaction against the actual Supabase schema. The transaction was rolled back; no account role, policy, table or function was persisted. This is not a real Auth-session or PostgREST HTTP test.
- PR #35 is merged to `main` as `8e3de66bf8151a110cb3d9d0b3e6966d81822e60`. Its PostgreSQL 17 account database security workflow and the other required GitHub Actions checks passed on the merge commit.

## Production environment verification (2027-01-02)

- The latest Vercel production deployment is **READY** on the previous `main` commit `cb16790239a9aa2a6e59989e6e66668cdff81b44`; `cybersaathi.abarjun.online` remains assigned. The PR #35 merge commit has not been deployed. The earlier Vercel check was blocked by the Hobby build-rate limit; no paid upgrade or production rollback was made.
- Vercel project environment-variable listing returned no variables. The deployed web app therefore has no configured `NEXT_PUBLIC_API_URL`, Supabase URL or publishable key through that project environment. Keep the public beta local-first; do not advertise hosted accounts or cloud sync as live.
- A Render service named `cybersaathi-guidance` is live on the free plan at `https://cybersaathi-guidance.onrender.com`. It runs from branch `codex/guidance-android`, has auto-deploy disabled and currently exposes only the `APP_ENV` variable name. Its startup logs show Uvicorn ready; that is not proof of endpoint-level functional or load testing.
- The web production deployment is configured in Vercel region `iad1`; the guidance API runs in Render Singapore. Revisit region alignment only after measuring actual API use and latency.


- No GitHub Releases are published. The Android package remains `0.5.0-rc.2`; the repository release guide says public launch is pending.
- The baseline dependency scans found 15 npm advisories and 50 Python vulnerability records. The merged PR #32 resolves the reported dependency findings; the final npm and pip audits both passed with zero known vulnerabilities. Frontend, backend (34 tests), E2E, browser extension, container smoke, Android lint/unit/APK/AAB and emulator instrumentation jobs passed.

## P0 — release blockers

1. [PR #35](https://github.com/AnandBinuArjun/cybersaathi/pull/35) is merged as feature-flagged code and its CI checks passed. Keep hosted accounts disabled until real Auth/PostgREST, SMTP and operational checks pass.
2. Rehearse the constrained `cs_transfer_api` role and RPC migration in a genuinely free isolated Supabase environment. The SQL was rollback-tested against production schema, not installed.
3. Test two real disposable Supabase Auth accounts for read/write isolation, export, deletion, transfer access and attempted cross-account access. Synthetic-identity tests are not a substitute.
4. Configure an approved SMTP provider and verify email delivery, verification and recovery flows with test recipients.
5. Confirm backup, restore, migration and rollback on disposable/staging data.
6. Keep dependency audit failures enforced by CI; npm and Python audits currently pass with zero known vulnerabilities.
7. Complete an application/API authorization review, including IDOR, rate limiting, session revocation, secrets, upload handling and sensitive-data logging.

## P1 — product and platform qualification

- Fix Android welcome-screen contrast and emergency-action clearance on narrow screens; verify English and Malayalam.
- Execute the documented Android hardware matrix, including low-memory hardware and Android 8.
- Test notification denial, quiet hours, rotation, background locking and first launch offline.
- Verify Android Keystore-backed vault behaviour and migrations across prior schemas on disposable copies.
- Test screen readers, TalkBack, keyboard navigation and 200% text scaling.
- Review Malayalam and regional-language content with fluent speakers.
- Verify cancellation, corrupt inputs, missing OCR models and screenshot correction/order flows.
- Confirm browser extension permissions, installation/update and URL handling.

## P2 — detection evidence

- Build an independently labelled, consented evaluation set with campaign/source separation.
- Report precision, recall, F1, false-positive rate and insufficient-information outcomes by language and category.
- Include legitimate messages and URLs, UPI/payment lures, impersonation, credential theft, remote access and social engineering.
- Preserve every confirmed miss/false alarm as a regression case.
- Keep synthetic regression scores clearly separated from field results.

## P3 — operational release

- Verify staging and production configuration, secrets, TLS, CORS and security headers.
- Verify monitoring, health checks, backup schedule, restore evidence and incident contacts.
- Produce a signed Android release/AAB and validate the release package on devices.
- Review Play Store privacy, permissions and Data Safety declarations.
- Publish privacy, terms, deletion/support guidance, known limitations, changelog and release notes.
- Create a versioned GitHub release only after release gates are met.

## Scope and evidence limitations

This is a repository/documentation and configuration audit, not a penetration test or a live production database assessment. Synthetic two-identity database tests passed inside a rollback-only transaction, but no real-user study, physical retail-device validation, real Supabase two-account session test, email-delivery proof or production restore drill is claimed here. Emulator tests passed but do not replace device qualification. These items require controlled environments, evidence and (where applicable) explicit owner authorization.

## Source records

- [Release work queue](../TASKS.md)
- [Database setup and runtime-role requirements](database/README.md)
- [Consumer evaluation protocol](CONSUMER_TESTS.md)
- [Threat model](THREAT_MODEL.md)
- [Release instructions](RELEASE_5.md)
- [Security workflow](../.github/workflows/security.yml)
- [PR #35](https://github.com/AnandBinuArjun/cybersaathi/pull/35)
