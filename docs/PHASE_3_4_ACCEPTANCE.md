# CyberSaathi — Phase 3.4 Closed Beta Readiness Report

| Milestone / Feature | Status | Source Files | Notes & Verification |
|---|---|---|---|
| 1. Android Instrumentation CI (`ubuntu-latest` API 29 `default` `x86_64`) | IN_PROGRESS | `.github/workflows/android-instrumentation.yml` | Emulator CI configured; `Android CI` (`lintDebug`, `testDebugUnitTest`, `assembleDebug`) verified green |
| 2. Genuine Malayalam OCR (`Tesseract4Android` + `tessdata_fast`) | IMPLEMENTED | `MalayalamOcrEngine.kt`, `OcrEngineFactory.kt`, `OcrModelInstaller.kt`, `OcrModelManager.kt` | Explicit ~4.2 MB user-consented download, staged `.part` verification, SHA-256 check, offline execution |
| 3. Vault Metadata Protection (SQLite v3 + Encrypted `resolved`) | IMPLEMENTED | `CyberSaathiDatabase.kt`, `AndroidVaultRepository.kt` | `resolved`, `risk_level`, `category`, notes, and summaries stored inside AES-256-GCM ciphertext; v3 migration scrubs legacy columns |
| 4. Application Locking & `FLAG_SECURE` | IMPLEMENTED | `MainActivity.kt`, `VaultLockManager.kt`, `VaultViewModel.kt` | Inactivity timer (`Immediate`, `1m`, `5m`, `15m`), `onStop()` lock, `FLAG_SECURE` when vault unlocked |
| 5. Offline Voice Assistance | IMPLEMENTED | `features/voice/OfflineVoiceManager.kt`, `MainAppShell.kt` | Verifies offline TTS voice availability before speaking protective guidance; never uses cloud TTS in Private Mode |
| 8. Safety Follow-Up Workflow | IMPLEMENTED | `features/followup/IncidentFollowUpScreen.kt` | Tailored recovery checklists and 1930/cybercrime.gov.in helplines based on user interaction |
| 11. Private Beta Feedback System | IMPLEMENTED | `features/feedback/BetaFeedbackScreen.kt` | Voluntary offline JSON feedback with automatic PII masking; zero private message retention by default |
| 12. Build Variants (`debug`, `beta`, `release`) | IMPLEMENTED | `apps/android/app/build.gradle.kts` | `versionCode = 2`, `versionName = "0.4.0-beta.1"`, resource shrinking enabled for `release` |
| 13–14. Physical Device Matrix | REQUIRES_DEVICE_TEST | `docs/ANDROID_DEVICE_TEST_PLAN.md` | Requires Samsung, Pixel, OnePlus, Xiaomi, and low-memory hardware verification |
