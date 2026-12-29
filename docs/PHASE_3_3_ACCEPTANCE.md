# Phase 3.3 · Accessibility, feedback and device checks

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](ANDROID_DEVICE_TEST_PLAN.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

| Milestone / Feature | Status | Source Files | Notes & Limitations |
|---|---|---|---|
| 1. Android Instrumentation CI (`macos-14` `arm64-v8a` emulator) | IMPLEMENTED | `.github/workflows/android-instrumentation.yml` | Switched from `ubuntu-latest` (no KVM) to `macos-14` HVF hardware-accelerated emulator |
| 2. Critical Screenshot Redaction & Manual Editor | IMPLEMENTED | `features/privacycheck/PrivacyCheckScreen.kt`, `RedactionCanvas.kt`, `RedactionHistoryManager.kt`, `RedactionExportValidator.kt`, `RedactionPreviewScreen.kt`, `RedactionExporter.kt` | Blocks empty/failed exports; displays exact empty-detection guidance; shows flattened preview before Sharesheet |
| 3. Vault Metadata Protection & v2 Migration | IMPLEMENTED | `data/local/CyberSaathiDatabase.kt`, `data/repositories/AndroidVaultRepository.kt` | SQLite v2 scrubs plaintext `risk_level`/`category`; `resolved`, summaries, notes, and assessments stay AES-256-GCM encrypted |
| 4. Vault States, Async ViewModel & Delete Confirmation | IMPLEMENTED | `features/vault/VaultViewModel.kt`, `VaultScreen.kt` | Explicit `VaultStatus` (`LOCKED`, `LOADING`, `UNLOCKED`, `EMPTY`, `STORAGE_ERROR`, `KEY_UNAVAILABLE`, `RECORD_ERROR`); never treats decryption failure as empty |
| 5. Biometric & Inactivity Auto-Lock | IMPLEMENTED | `features/vault/VaultLockManager.kt`, `MainActivity.kt`, `SettingsScreen.kt` | Supports Immediate on background, 1m, 5m, 15m inactivity via `onUserInteraction()` + `onStop()` |
| 6. Malayalam OCR & Model Integrity | IMPLEMENTED | `data/ocr/OcrModelManager.kt`, `LocalLanguageManager.kt`, `AndroidOcrRepository.kt` | Bundled ML Kit handles English/Manglish; Malayalam model status & SHA-256 verifier prepared; manual edit fallback active without cloud OCR |
| 7–8. Localisation & Simple Mode + TTS | IMPLEMENTED | `res/values/strings.xml`, `res/values-ml/strings.xml`, `MainAppShell.kt` | 4-action Simple Mode + local `TextToSpeech` protective guidance |
| 9. Saathi Quick Access | IMPLEMENTED | `features/quickaccess/CyberSaathiTileService.kt`, `CyberSaathiWidgetProvider.kt`, `res/xml/shortcuts.xml` | Quick Settings tile, 4-button Home Widget, and App Shortcuts |
| 10. Transparent Privacy Dashboard | IMPLEMENTED | `features/privacy/PrivacyDashboardScreen.kt` | Real processing, storage, biometric, temp-cleanup, and permissions status |
| 12. Expanded Instrumentation & Unit Tests | IMPLEMENTED | `BetaFeaturesTest.kt`, `EmergencyNavigationTest.kt`, `MessageAssessmentTest.kt`, `CyberSaathiInstrumentationTest.kt` | Isolated Compose UI tests + unit tests |
| 14. Physical Device Matrix | REQUIRES_DEVICE_TEST | `docs/ANDROID_DEVICE_TEST_PLAN.md` | Requires real Samsung/Pixel/OnePlus/Xiaomi hardware validation |
