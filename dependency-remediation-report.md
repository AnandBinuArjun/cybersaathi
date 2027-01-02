# Dependency remediation and release-candidate validation

**Candidate:** PR #32, branch `security/python-qualification-run`

## Dependency results

- npm audit: **0 vulnerabilities**.
- pip-audit: **0 known vulnerabilities**.
- Web packages upgraded to Next 16.5.3, next-intl 4.17.5, Vitest 5.1.2, jsdom 31.3.0 and matching coverage package.
- Python packages upgraded to FastAPI 0.170.9, PyJWT 2.15.1, pytest 9.0.3 and python-multipart 0.0.31. Starlette is resolved compatibly through FastAPI rather than pinned as an incompatible direct dependency.

## Verified CI evidence

- Frontend TypeScript: passed.
- Vitest unit tests: passed.
- Next production build: passed.
- Backend dependency installation and pip-audit: passed.
- Backend CI: **34 tests passed** after updating the public API test to assert HTTP behaviour rather than FastAPI's internal route representation.
- Alembic upgrade, downgrade and re-upgrade: passed against the disposable CI database.
- Playwright E2E: passed.
- Browser extension tests: passed.
- Container smoke test: passed.
- Strict frontend and backend security audit jobs: passed.

## Android and deployment evidence

At the time of this report update, Android lint/unit/APK/AAB and emulator instrumentation jobs were still running. The Android build and emulator compilation phases had succeeded; emulator instrumentation was in progress. No signed Play Store AAB is claimed.

Vercel production remains the existing local-first beta. The PR preview deployment was still queued. No production environment variables, Supabase migrations, account enablement, or Render service configuration were changed.

## Important limitations

CI success does not establish physical-device compatibility, accessibility certification, real-world scam detection accuracy, production account isolation, email delivery, backup/restore, rollback, or a signed store release. These remain explicit launch gates.
