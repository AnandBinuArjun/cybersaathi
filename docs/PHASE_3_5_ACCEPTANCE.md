# Phase 3.5 · Internal build and migration evidence

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](TESTING.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

## Release Candidate Architecture

```mermaid
flowchart TB
    CI["GitHub Actions: lintDebug + testDebugUnitTest + assembleDebug + assembleBeta"] --> APK["app-debug.apk & app-beta.apk (0.4.0-beta.1)"]
    Vault["CyberSaathiDatabase v4 (migration_pending=1 preserves legacy resolved)"] --> Unlock["BiometricPrompt Unlock -> Re-encrypt into AES-256-GCM Payload"]
    OCR["OcrModelManifest (tessdata_fast 4.1.0, pinned SHA-256)"] --> Verify["OcrModelVerifier (SHA-256 + TessBaseAPI.init)"] --> Ready["MalayalamOcrEngine & MixedLanguageOcrEngine"]
```

| Milestone | Status | Source Files | Verification & Notes |
|---|---|---|---|
| 1. Android Emulator CI (`macos-latest` `arm64-v8a`) | IN_PROGRESS | `.github/workflows/android-instrumentation.yml` | Switched from non-KVM `ubuntu-latest` to `macos-latest` HVF; `Android CI` (`lintDebug`, `testDebugUnitTest`, `assembleDebug`, `assembleBeta`) verified |
| 2. Vault v4 Migration Data Preservation | IMPLEMENTED | `CyberSaathiDatabase.kt`, `AndroidVaultRepository.kt` | Preserves legacy `resolved` flags via `migration_pending = 1` until authorised vault unlock re-encrypts them into `VaultEntryPayload` |
| 3. Secure OCR Model Installation | IMPLEMENTED | `OcrModelManifest.kt`, `OcrModelVerifier.kt`, `OcrModelInstallationState.kt`, `OcrModelInstaller.kt` | Pinned `tessdata_fast` `4.1.0` (`5,275,996` bytes, SHA-256 `bd05cbf1...cdb4`), staged `.part`, verified before activation |
| 4. Malayalam Privacy Redaction | IMPLEMENTED | `PrivacyCheckScreen.kt`, `OcrEngineFactory.kt` | User-selectable `ENGLISH` / `MALAYALAM` / `MIXED` OCR inside Screenshot Privacy Check |
| 5. Mixed-Language OCR Reconciliation | IMPLEMENTED | `OcrEngineFactory.kt` (`MixedLanguageOcrEngine`) | Line-grouped reading order + IoU overlap deduplication |
| 6. Verified Offline Capabilities | IMPLEMENTED | `OfflineCapabilitiesScreen.kt`, `OfflineVoiceManager.kt` | Honest per-capability offline status without fabricated readiness percentages |
| 9. Personal Digital Safety Checkup | IMPLEMENTED | `features/checkup/SecurityCheckupScreen.kt` | Separates observable device screen-lock status from self-reported habits |
| 10. Private Beta Feedback Refinement | IMPLEMENTED | `features/feedback/BetaFeedbackScreen.kt` | Voluntary offline JSON feedback with `LocalPiiRedactor` masking |
| 11. Debug & Internal Beta APK Variants | IMPLEMENTED | `apps/android/app/build.gradle.kts`, `.github/workflows/android-ci.yml` | `versionCode = 2`, `versionName = "0.4.0-beta.1"`, `assembleDebug` + `assembleBeta` |
| 12–14. Physical Device Matrix | REQUIRES_DEVICE_TEST | `docs/ANDROID_DEVICE_TEST_PLAN.md` | Requires Samsung, Pixel, OnePlus, Xiaomi hardware validation |
