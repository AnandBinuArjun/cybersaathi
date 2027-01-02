# Release work queue

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

Use this list to record deliverables. Link test reports to a commit and keep personal data out of evidence.

## Shipping audit

- [x] Evidence-based [project audit](docs/PROJECT_AUDIT.md).
- [x] Dependency-ordered [shipping roadmap](docs/SHIPPING_ROADMAP.md).
- [x] [PR #35 account API security review](docs/ACCOUNT_API_SECURITY_REVIEW.md).
- [x] [Supabase security baseline](docs/SUPABASE_SECURITY_BASELINE.md) and function privilege hardening.
- [x] Fail-closed npm and Python dependency audit gates; current audits pass.
- [ ] Complete live staging DB isolation, email, backup/restore and rollback evidence.
- [ ] Complete physical-device/accessibility and consented detection evaluation.

## Implemented in the candidate

- [x] Local text, URL and QR checks with explanations.
- [x] Android share review, encrypted local history and optional Malayalam OCR.
- [x] Family text exchange, manual browser transfers and community counts.
- [x] Transactional web restore, previous-vault recovery and an offline checker.
- [x] Android SDK 36 build, emulator matrix and container smoke workflow.

## Before wider distribution

- [ ] Correct Android welcome contrast and emergency action clearance on small screens. Recheck both languages.
- [ ] Test two real disposable Supabase Auth accounts through PostgREST, including export, deletion and cross-account isolation.
- [ ] Establish identity closure, retention periods and support procedures.
- [ ] Check the signed build on the [hardware matrix](docs/ANDROID_DEVICE_TEST_PLAN.md).
- [ ] Review Malayalam and other regional text with speakers. Record accessibility findings.
- [ ] Evaluate fresh, consented examples and document missed scams and false alarms.
- [ ] Review official resources, privacy statements, permissions and Play declarations.
- [ ] Exercise restore and rollback. Record release approval and halt criteria.

## Follow-up engineering

- [ ] Separate account data controls from the web cloud sync permission.
- [ ] Scope Android transfer interoperability using synthetic fixtures.
- [ ] Assess full translations for the four quick-check languages.

See [known limitations](KNOWN_ISSUES.md), [release instructions](docs/RELEASE_5.md), [project audit](docs/PROJECT_AUDIT.md) and [shipping roadmap](docs/SHIPPING_ROADMAP.md).
