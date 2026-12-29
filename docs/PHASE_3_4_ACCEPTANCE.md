# Phase 3.4 · Vault metadata and Malayalam OCR

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](VAULT_MIGRATION_VERIFICATION.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

## Closed Beta Architecture Overview

```mermaid
flowchart TB
    Entry["App Launch / Sharesheet / Quick Tile / Widget"] --> Nav["Typed AppDestination Router"]
    Nav --> Scan["Message / Screenshot OCR (ML Kit + Tesseract Mal) / URL & QR"]
    Scan --> Result["Bilingual Assessment + Saathi Explain + Incident Follow-Up + Beta Feedback"]
    Result --> Vault["Keystore AES-256-GCM Vault (SQLite v3 + BiometricPrompt + FLAG_SECURE)"]
    Nav --> Privacy["Privacy Check (Manual + Auto PII Redaction) & Privacy Dashboard"]
```

| Milestone / Feature | Status | Source Files | Notes & Verification |
|---|---|---|---|
| 1. Android CI (`lintDebug`, `testDebugUnitTest`, `assembleDebug`) | VERIFIED | `.github/workflows/android-ci.yml` | Passed on `9f897dc` (`app-debug.apk`, `113184236` bytes) |
| 1b. Android Instrumentation CI (`ubuntu-latest` API 29 `default` `x86_64`) | IN_PROGRESS | `.github/workflows/android-instrumentation.yml` | Running on GitHub Actions emulator |
| 2. Genuine Malayalam OCR (`Tesseract4Android 4.9.0` + `tessdata_fast`) | IMPLEMENTED | `MalayalamOcrEngine.kt`, `OcrEngineFactory.kt`, `OcrModelInstaller.kt`, `OcrModelManager.kt` | Explicit ~4.2 MB user-consented download, `.part` staging, SHA-256 check |
| 3. Vault Metadata Protection (SQLite v3 + Encrypted `resolved`) | IMPLEMENTED | `CyberSaathiDatabase.kt`, `AndroidVaultRepository.kt` | `resolved`, `risk_level`, `category`, notes, and summaries stored inside AES-256-GCM ciphertext |
| 4. Application Locking & `FLAG_SECURE` | IMPLEMENTED | `MainActivity.kt`, `VaultLockManager.kt`, `VaultViewModel.kt` | Inactivity timer (`Immediate`, `1m`, `5m`, `15m`), `onStop()` lock, `FLAG_SECURE` when unlocked |
| 5. Offline Voice Assistance | IMPLEMENTED | `features/voice/OfflineVoiceManager.kt`, `MainAppShell.kt` | Verifies offline TTS voice availability before speaking protective guidance |
| 8. Safety Follow-Up Workflow | IMPLEMENTED | `features/followup/IncidentFollowUpScreen.kt` | Tailored recovery checklists and 1930 / `cybercrime.gov.in` helplines |
| 11. Private Beta Feedback System | IMPLEMENTED | `features/feedback/BetaFeedbackScreen.kt` | Voluntary offline JSON feedback with automatic PII masking |
| 12. Build Variants (`debug`, `beta`, `release`) | IMPLEMENTED | `apps/android/app/build.gradle.kts` | `versionCode = 2`, `versionName = "0.4.0-beta.1"`, resource shrinking enabled for `release` |
| 13–14. Physical Device Matrix | REQUIRES_DEVICE_TEST | `docs/ANDROID_DEVICE_TEST_PLAN.md` | Requires Samsung, Pixel, OnePlus, Xiaomi hardware verification |
