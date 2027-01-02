# Project audit — production readiness

**Audit date:** 2027-01-02  
**Repository:** [AnandBinuArjun/cybersaathi](https://github.com/AnandBinuArjun/cybersaathi)  
**Branch reviewed:** `main`

## Executive assessment

**Current classification: Beta / release-candidate work in progress — not approved for public production launch.**

The repository already contains substantial web, Android, extension, API, privacy and test infrastructure. The remaining risk is not primarily a lack of features; it is proving that account-linked services, database access, device behaviour and operational recovery are safe under real conditions.

## Verified findings

| Area | Finding | Shipping impact |
| --- | --- | --- |
| Product scope | README documents web/PWA, Android, Chromium extension and FastAPI capabilities. | Existing features need qualification, not wholesale rebuilding. |
| Release queue | `TASKS.md` still lists Android contrast/small-screen fixes, staging two-account tests, identity closure/retention, hardware checks, language review, consented detection evaluation and restore/rollback. | Open release work. |
| Database | `docs/database/README.md` says the initial schema is closed, browser roles are unprivileged, and authenticated traffic requires a separate scoped runtime role and two-account isolation tests. | **P0** before enabling authenticated traffic. |
| PR #10 | Draft PR describes encrypted transfers/export/deletion and community/localization changes; its description explicitly leaves database role permissions, live two-user isolation and mail delivery unverified. | Do not merge or enable cloud features until these checks pass. |
| Security CI | PR #11 removes the failure-swallowing behaviour. The latest dependency audit now fails the workflow when high-severity advisories are present. | **P0**: resolve the reported dependency advisories; do not weaken the gate. |
| Consumer validation | `docs/CONSUMER_TESTS.md` explicitly says no participant study has been conducted by CI. | Do not claim user validation. |
| Detection evidence | The consumer protocol describes author-labelled synthetic sets and explicitly warns they are not population accuracy. | Publish no real-world accuracy claim from these results. |
| Android qualification | The consumer protocol calls for Android 8/current/low-memory device testing, accessibility, offline, notification, OCR and vault migration checks. | Real-device evidence remains necessary. |
| Release process | README identifies Android `0.5.0-rc.2`; no production release approval is established by this audit. | Release candidate must remain distinct from production. |

## Additional live checks (2027-01-02)\n\n- PR #11 preview deployment succeeded. Backend CI, frontend CI, E2E CI, browser-extension CI and container smoke checks succeeded on the reviewed PR head.\n- The Security Checks workflow failed at `npm audit --audit-level=high`. This is an intentional fail-closed result; dependency remediation is still outstanding.\n- The connected Supabase project reports no registered migration records. Treat this as a migration-history gap until reconciled with the repository's schema/bootstrap process; do not infer that the database has no schema.\n- Supabase's security advisor reports 23 informational `RLS Enabled No Policy` findings in the `cybersaathi` schema. These tables currently have RLS enabled and no policies; the reviewed catalog showed no direct table grants to `anon`, `authenticated` or `service_role`. Keep them inaccessible by default unless a reviewed access path and explicit policies are required.\n- The `public.rls_auto_enable()` event-trigger function's execute privilege was restricted to the database owner; a transactional probe confirmed the event trigger still enables RLS on newly created public tables. This was a privilege-hardening change, not a schema/data migration.\n\n## Production environment verification (2027-01-02)

- The existing Vercel production deployment is **READY** on `main` at commit `5f5bee8c5d66172928c52c3a409205760cedd471`, with `cybersaathi.abarjun.online` assigned. This is the Dependabot configuration merge; no application runtime code was changed by that merge.
- Vercel project environment-variable listing returned no variables. The deployed web app therefore has no configured `NEXT_PUBLIC_API_URL`, Supabase URL or publishable key through that project environment. Keep the public beta local-first; do not advertise hosted accounts or cloud sync as live.
- A Render service named `cybersaathi-guidance` is live on the free plan at `https://cybersaathi-guidance.onrender.com`. It runs from branch `codex/guidance-android`, has auto-deploy disabled and currently exposes only the `APP_ENV` variable name. Its startup logs show Uvicorn ready; that is not proof of endpoint-level functional or load testing.
- The web production deployment is configured in Vercel region `iad1`; the guidance API runs in Render Singapore. Revisit region alignment only after measuring actual API use and latency.

- Dependabot configuration PR #12 was merged to `main` at `5f5bee8c5d66172928c52c3a409205760cedd471`. Weekly updates are configured for npm, pip, Docker and GitHub Actions.
- PR #11's earlier checks passed for frontend, backend, E2E, browser extension, container smoke and Vercel preview; its strict security workflow exposed the baseline advisories. The consolidated PR #32 now passes frontend CI, backend CI (34 tests), E2E, browser extension, both dependency audits and the container smoke test. Android build/emulator jobs are pending completion.
- PR #13 runs an isolated dependency-remediation trial. It may perform major dependency upgrades only on its own branch, records the resulting dependency files and test/audit results, and must not be merged unless the validation report and follow-up checks are clean.

- No GitHub Releases are published. The Android package remains `0.5.0-rc.2`; the repository release guide says public launch is pending.
- The baseline npm audit reported **15 advisories: 8 moderate, 3 high and 4 critical**. The isolated web upgrade in PR #32 now reports zero npm vulnerabilities, with TypeScript, Vitest and the Next production build passing. The baseline Python audit reported **50 vulnerability records across four packages** (`pytest`, `PyJWT`, `python-multipart`, and transitive `starlette`). The PR #32 candidate now reports zero pip-audit findings; the backend CI passed 34 tests and the disposable SQLite migration cycle passed. Android build and emulator instrumentation are still running at the time of this update.

## P0 — release blockers

1. Review and complete PR #10 only after its database and delivery dependencies are independently verified.
2. Configure a dedicated server-side database runtime role with least privilege and scoped policies. Never use an owner/admin key as the application runtime identity.
3. Test two disposable accounts for read/write isolation, export, deletion, transfer access and attempted cross-account access.
4. Verify email delivery, verification and recovery flows in staging.
5. Confirm backup, restore, migration and rollback on disposable/staging data.
6. Remove swallowed dependency-audit failures and ensure security CI is a real gate.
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

This is a repository/documentation and configuration audit, not a penetration test or a live production database assessment. No real-user study, physical-device validation, live two-account isolation test, email-delivery proof or production restore drill is claimed here. These items require controlled environments, evidence and (where applicable) explicit owner authorization.

## Source records

- [Release work queue](../TASKS.md)
- [Database setup and runtime-role requirements](database/README.md)
- [Consumer evaluation protocol](CONSUMER_TESTS.md)
- [Threat model](THREAT_MODEL.md)
- [Release instructions](RELEASE_5.md)
- [Security workflow](../.github/workflows/security.yml)
- [Draft PR #10](https://github.com/AnandBinuArjun/cybersaathi/pull/10)
