# Phase 3.0 · First Android build

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](ANDROID_ARCHITECTURE.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

## Implemented Native Android Modules (`apps/android/`)
- **Gradle & Version Catalogue:** `gradle/libs.versions.toml`, `build.gradle.kts`, `app/build.gradle.kts` (`com.cybersaathi.app`, `minSdk = 26`, `targetSdk = 35`).
- **Kingfisher Design System:** `core/designsystem/Theme.kt` (`#050D20`, `#0757FF`, `#24EACB`, `#FF8800`, Dark & Light Material 3 themes).
- **Android Sharesheet (`ACTION_SEND`):** `AndroidManifest.xml` & `MainActivity.kt` handling `text/plain` and `image/*` for explicit user review before analysis.
- **Native Offline Detection Engine:** `domain/detection/RiskEngine.kt` (`TextNormaliser`, `LanguageDetector`, `RedactionEngine`, `RiskEngine`) with bilingual English & Malayalam explanations.
- **Android Keystore Vault:** `core/security/AndroidVaultManager.kt` (`AES/GCM/NoPadding` 256-bit key in `AndroidKeyStore`).
- **Compose Screens:** Onboarding, Home, Scanner & Result Card, Local Assistant, Emergency Assistance (India 1930, UK 159/Action Fraud, UAE 901), and Privacy Settings (`MainAppShell.kt`, `ScannerAndResultScreens.kt`).
- **Unit Tests & CI:** `RiskEngineParityTest.kt` and `.github/workflows/android-ci.yml`.

## Environment Limitation
- Java JDK and Android SDK are not installed on the current local Windows workstation (`java` not found, `ANDROID_HOME` unset), so `gradle lintDebug testDebugUnitTest assembleDebug` is configured to run in GitHub Actions (`.github/workflows/android-ci.yml`).
