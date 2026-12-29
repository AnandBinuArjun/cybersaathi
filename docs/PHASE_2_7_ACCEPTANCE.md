# Phase 2.7 · Privacy and processing controls

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](PRIVACY_ARCHITECTURE.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

| Task | Priority | Status | Source Files | Automated Tests & Result | Limitations / Config |
|---|---|---|---|---|---|
| Task 01: Fix Playwright E2E CI | P0 | IMPLEMENTED | `AssessmentResultCard.tsx`, `cybersaathi.spec.ts` | `vitest`, `tsc`, `next build` pass; Playwright runs in CI | Needs live browser CI run |
| Task 02: Atomic Staged Vault Restoration | P0 | VERIFIED | `backupValidator.ts`, `restoreManager.ts`, `vaultService.ts`, `history/page.tsx` | `vaultRestore.test.ts` passes | IndexedDB quota depends on browser |
| Task 03: Inactivity & Cross-Tab Auto-Lock | P0 | IMPLEMENTED | `VaultProvider.tsx` | `vaultCrypto.test.ts` passes | Browser tab timers throttled when sleeping |
| Task 04: Complete Supabase Auth Lifecycle | P0 | IMPLEMENTED | `auth/login`, `register`, `forgot-password`, `reset-password`, `callback` | `test_auth_and_ai.py` + `next build` pass | Requires Supabase project email/OAuth config |
| Task 05: Separate Dev/Prod Alembic Migrations | P0 | VERIFIED | `services/api/app/main.py`, `alembic/` | `alembic upgrade` + `pytest` pass | Prod requires running `alembic upgrade head` |
| Task 06: On-Device Screenshot OCR (`tesseract.js`) | P1 | IMPLEMENTED | `ocrService.ts`, `ScamChecker.tsx` | `tsc` + `next build` pass | Language `.traineddata` fetched on first OCR use |
| Task 07: VirusTotal & Web Risk Explicit Consent | P1 | VERIFIED | `routes.py` (`/reputation/url`), `api.ts` | `test_intel_ocr_redaction.py` passes | API keys configured in gitignored `.env` |
| Task 08: Cloud AI Per-Submission Consent | P1 | IMPLEMENTED | `assistant/page.tsx`, `api.ts` | `privacyPolicy.test.ts` + `next build` pass | External LLM requires `AI_PROVIDER=ollama` |
| Task 09: Saathi Privacy Check (`/privacy-check`) | P1 | IMPLEMENTED | `app/privacy-check/page.tsx` | `next build` passes | Automated PII regex may miss unstructured text |
| Task 10: Offline PWA (`sw.js` + Manifest) | P1 | IMPLEMENTED | `public/sw.js`, `manifest.webmanifest` | `next build` passes | Needs offline browser smoke verification |
| Task 11-12: Localisation & Expanded E2E | P1 | VERIFIED | `en.json`, `ml.json`, `i18n-parity.test.ts`, `cybersaathi.spec.ts` | `11` Vitest + `14` Pytest pass | Multi-viewport screenshots run in CI |
