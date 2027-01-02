# Shipping roadmap

This roadmap is evidence-driven. A task is not complete because code exists or a build passes; it is complete only when its acceptance evidence is recorded.

## Status definitions

- **Pending:** not started or no evidence supplied.
- **In progress:** actively being implemented.
- **Blocked:** requires access, approval, a device, a human review or an external service.
- **Completed:** implementation and acceptance evidence are recorded.

## Phase 0 — Stabilise the release candidate

The [PR #35 account API security review](ACCOUNT_API_SECURITY_REVIEW.md) records the merged, feature-flagged implementation and the live integration evidence still required; merge is not approval to enable hosted accounts.

| Priority | Task | Status | Completion evidence |
| --- | --- | --- | --- |
| P0 | Review PR #35 diff and its database/runtime assumptions | Completed | PR #35 merged as feature-flagged code; static review, rollback-only DB test and required GitHub Actions checks passed |
| P0 | Verify runtime DB role and scoped policies | Blocked | Staging role configuration and permission tests |
| P0 | Verify two-account isolation, export and deletion | Blocked | Automated and manual staging evidence |
| P0 | Verify email delivery and recovery | Blocked | Staging delivery and recovery test report |
| P0 | Verify migration, backup, restore and rollback | Blocked | Rehearsal logs and restore verification |

## Phase 1 — Security gates

| Priority | Task | Status | Completion evidence |
| --- | --- | --- | --- |
| P0 | Make dependency audit failures visible to CI | Completed | Security workflow enforces failures; npm and Python audits report zero known vulnerabilities on the merged PR #35 commit |
| P0 | Review API authorization and IDOR boundaries | Pending | Tests for unauthenticated, unauthorized and cross-account requests |
| P0 | Review rate limits, sessions, secrets and sensitive logging | Pending | Security review and regression tests |
| P1 | Review CORS, TLS, headers, uploads and storage access | Pending | Staging configuration evidence |

## Phase 2 — Product and device qualification

| Priority | Task | Status | Completion evidence |
| --- | --- | --- | --- |
| P1 | Fix Android welcome contrast and narrow-screen emergency actions | Pending | Screenshots and UI tests in English and Malayalam |
| P1 | Complete Android hardware matrix | Blocked | Results from Android 8, current and low-memory devices |
| P1 | Verify Keystore, vault migration and recovery | Pending | Disposable-device migration/recovery test report |
| P1 | Complete accessibility checks | Pending | Keyboard, TalkBack/screen reader and 200% font results |
| P1 | Review regional-language content | Blocked | Fluent-speaker review record |
| P1 | Validate extension install, permissions and updates | Pending | Browser test evidence |

## Phase 3 — Detection validation

| Priority | Task | Status | Completion evidence |
| --- | --- | --- | --- |
| P2 | Create independently labelled, consented evaluation set | Blocked | Dataset provenance, consent and labelling protocol |
| P2 | Measure precision, recall, F1 and false positives by language | Pending | Reproducible evaluation report |
| P2 | Add confirmed misses and false alarms as regressions | Pending | Automated regression tests |

## Phase 4 — Operations and release

| Priority | Task | Status | Completion evidence |
| --- | --- | --- | --- |
| P1 | Verify staging/production configuration and secrets | Pending | Configuration checklist with secrets excluded |
| P1 | Verify monitoring, backup and restore | Pending | Alerts and restore rehearsal |
| P1 | Build and validate signed Android release | Pending | Signed AAB and device validation |
| P1 | Complete privacy, deletion and Play declarations | Pending | Reviewed policy and store declarations |
| P1 | Publish release notes and known limitations | Pending | Versioned release documentation |
| P1 | Create GitHub release after all gates pass | Blocked | Release approval and tag |

## Release gate

Do not label CyberSaathi production-ready until all P0 tasks are completed, no unresolved critical/high security findings remain, the required device and accessibility checks are evidenced, and rollback has been rehearsed. Synthetic detection results must never be represented as field accuracy.

## Current evidence baseline

The repository already documents web, Android, extension and API functionality, automated CI, synthetic detection regression tests and a release candidate. The remaining work above is qualification and hardening, not a mandate to rewrite existing components.
