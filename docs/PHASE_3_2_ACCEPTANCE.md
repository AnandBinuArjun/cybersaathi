# Phase 3.2 · Android beta storage and OCR

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](MALAYALAM_OCR_VERIFICATION.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

| Feature | Status | Key Files |
|---|---|---|
| Typed Navigation & Emergency Shortcut | IMPLEMENTED | `core/navigation/AppDestination.kt`, `MainAppShell.kt` |
| Incoming Sharesheet Review | IMPLEMENTED | `features/sharesheet/IncomingContentParser.kt`, `ShareReviewScreen.kt` |
| On-Device Screenshot OCR (ML Kit Latin + Manual Malayalam fallback) | IMPLEMENTED | `data/ocr/AndroidOcrRepository.kt`, `ImageValidator.kt`, `ImagePreprocessor.kt`, `features/screenshot/ScreenshotScreen.kt` |
| Screenshot Privacy Check (PII Coordinate Redaction & Flattened PNG Export) | IMPLEMENTED | `features/privacycheck/PrivacyCheckScreen.kt`, `SensitiveRegionMapper.kt`, `RedactionExporter.kt` |
| Encrypted Keystore Vault & Biometric Unlock | IMPLEMENTED | `data/local/CyberSaathiDatabase.kt`, `data/repositories/AndroidVaultRepository.kt`, `features/vault/VaultLockManager.kt`, `VaultScreen.kt` |
| Interactive Local Saathi Assistant | IMPLEMENTED | `features/assistant/AssistantScreen.kt` |
| Saathi Explain (Bilingual Evidence Breakdown) | IMPLEMENTED | `features/explain/SaathiExplainScreen.kt` |
| QR Scanner (CameraX + Gallery + Torch) | IMPLEMENTED | `features/qr/QrScannerScreen.kt`, `domain/detection/UrlAnalyser.kt` |
| Saathi Simple Mode + Offline TTS | IMPLEMENTED | `features/home/MainAppShell.kt`, `features/settings/SettingsScreen.kt` |
| Android Emulator Instrumentation CI | IMPLEMENTED | `.github/workflows/android-instrumentation.yml`, `androidTest/CyberSaathiInstrumentationTest.kt` |
| Physical Device Matrix Testing | REQUIRES_DEVICE_TEST | `docs/ANDROID_DEVICE_TEST_PLAN.md` |

## Limitations & Notes
- Bundled offline ML Kit OCR (`com.google.mlkit:text-recognition:16.0.1`) recognises Latin script (English and Manglish). Malayalam script OCR requires an explicit Malayalam OCR model; CyberSaathi surfaces this limitation and provides an editable text review fallback without falling back to cloud OCR.
- Vault records store AES-256-GCM ciphertext and IV in SQLite (`cybersaathi_encrypted_vault.db`) alongside minimal non-sensitive metadata (`id`, `created_at_ms`, `risk_level`, `category`, `resolved`).
