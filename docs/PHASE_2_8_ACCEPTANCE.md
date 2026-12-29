# Phase 2.8 · Web beta and recovery

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](VAULT_RECOVERY.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

| Feature | Expected Behaviour | Test Identifier | Result | Remaining Limitation |
|---|---|---|---|---|
| Assessment-Level ML Localisation (Task 01) | Clicking "Explain in Malayalam" translates risk badge, summary, actions & buttons locally | `cybersaathi.spec.ts` | IMPLEMENTED | Pending live CI Playwright run |
| Crash-Safe Vault Restoration (Task 02) | Stages & verifies backup in memory/staging before atomic IndexedDB swap + rollback snapshot | `vaultRestore.test.ts` | VERIFIED | Browser IndexedDB quota limits apply |
| Local OCR & Image Validation (Task 03) | Magic-byte, dimension & pixel validation + Tesseract.js local extraction | `ocrService.ts`, `imageValidator.ts` | IMPLEMENTED | Language `.traineddata` fetched on first OCR use |
| Auto Screenshot Redaction (Task 04) | Detects sensitive words via OCR, maps bounding boxes, exports solid-black PNG | `privacy-check/page.tsx` | IMPLEMENTED | Automated detection may miss unstructured items |
| Offline PWA & `/settings/offline` (Task 05) | Registers `/sw.js` shell cache excluding `/api/*` & `/auth/*` | `SwRegistrar.tsx`, `sw.js` | IMPLEMENTED | Requires live offline browser test |
| Optional URL Reputation (Task 06) | Explicit consent panel before calling `/api/v1/reputation/url` | `AssessmentResultCard.tsx`, `routes.py` | VERIFIED | Keys configured in `.env` |
| Saathi Explain (Task 07) | Interactive phrase highlighting & bilingual explanations | `HighlightedMessage.tsx` | IMPLEMENTED | Covers core deterministic phrase patterns |
| Before You Pay (Task 08) | Local payment/UPI QR review + 5-question safety checklist | `before-you-pay/page.tsx` | IMPLEMENTED | Never verifies bank account ownership |
| 520-Example Synthetic Evaluation (Task 11) | Measures precision, recall, F1, FPR, latency | `evaluation_runner.py` | VERIFIED | Synthetic corpus; human-reviewed corpus needed |
