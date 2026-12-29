# Phase 3.7 · Internal beta verification

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](RELEASE_5.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

The branch is for development testing. No public release or production signing is included. Check the workflows on the pull request for the exact revision under test.

## Verification checklist

- Run the Android lint and unit tasks for debug and beta, assemble both APKs and verify their signatures and SHA-256 files. A CI development key may change between runs. Avoid uninstalling an existing app with important local evidence to work around signing differences.
- Run connectedDebugAndroidTest on API 33 with hardware acceleration. Require successful execution of the risk badge, stale result, emergency and payment reset tests. Collect reports even on failure.
- Run web typecheck, Vitest, production build and Playwright. Run the backend migration checks and pytest including test_advisories.py.
- On physical devices test failed and interrupted model updates, correct offline voice choice, notification denial, biometric cancellation, background locking, process death and upgrades from each vault schema using disposable fixtures. Hardware results are pending.
- Test at 200% font scale with TalkBack in English and Malayalam. Use only synthetic data in screenshots and reports.

## Outstanding scope

Full hardware qualification, legacy vault migration evidence, held-out accuracy evaluation, combined multi-image OCR, full app translation and live advisory ingestion remain open. No benchmark or end-to-end encryption claim follows from these changes.

See [feature parity](FEATURE_PARITY.md).
