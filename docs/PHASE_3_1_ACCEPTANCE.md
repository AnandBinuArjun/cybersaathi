# Phase 3.1 · Android scanning and review

[CyberSaathi](../README.md) / [Documentation](README.md) / Historical acceptance reports

> **Historical acceptance record.** Versions, test counts, contact details and outstanding items below belong to this milestone. For current guidance use the [maintained guide](SMART_SHARE.md) and [candidate status](../IMPLEMENTATION_STATUS.md).

## Application Metadata
- **Application ID:** `com.cybersaathi.app`
- **Minimum SDK:** `26` (Android 8.0)
- **Compile / Target SDK:** `35` (Android 15)
- **UI Stack:** Kotlin 2.0.21 + Jetpack Compose + Material 3

## Implemented Milestones
1. **Android CI & Gradle Wrapper (`.github/workflows/android-ci.yml`)**
   - Fixed `android-actions/setup-android@v3` SDK package list (`platform-tools`, `platforms;android-35`, `build-tools;35.0.0`), removing legacy `tools`.
   - Added Gradle wrapper generation/validation (`./gradlew --version`), lint (`./gradlew lintDebug`), unit tests (`./gradlew testDebugUnitTest`), debug APK assembly (`./gradlew assembleDebug`), SHA-256 checksum verification, and artifact uploads (`CyberSaathi-Android-Debug` & `CyberSaathi-Android-Reports`).
2. **Adaptive Kingfisher Launcher Icon & Theme**
   - Added adaptive launcher icons (`res/mipmap-anydpi-v26/ic_launcher.xml` & `ic_launcher_round.xml`) using `ic_kingfisher_symbol.png` on `#050D20` Midnight Navy background.
   - Configured `@android:style/Theme.Material.NoActionBar` in `AndroidManifest.xml` with `allowBackup="false"`.
3. **DataStore Preferences & ViewModels**
   - Added `UserPreferencesRepository.kt`, `OnboardingViewModel.kt`, and `SettingsViewModel.kt` persisting onboarding completion, language (`en`/`ml`), theme (`SYSTEM`/`DARK`/`LIGHT`), Private Mode (default `true`), and vault auto-lock timeout without storing sensitive content or encryption keys.
4. **Native On-Device Safety Features**
   - **Message Scam Checker (`ScannerScreen`):** Bilingual (`en`/`ml`) local risk assessment with human-readable localized risk badges and `ACTION_SEND` Sharesheet support (non-repeating on activity recreation).
   - **Website & QR Scanner (`QrAndUrlScreen`):** CameraX + ML Kit BarcodeScanning with runtime camera permission handling and on-device `UrlAnalyser` (IP literals, `@` userinfo, Punycode, shorteners, suspicious TLDs, brand impersonation, UPI QR guidance).
   - **Before You Pay (`BeforeYouPayScreen`):** Interactive UPI/payment/remote-access red-flag checklist in English & Malayalam.
   - **Saathi Privacy Check (`PrivacyCheckScreen`):** On-device `LocalPiiRedactor` for phone numbers, emails, OTPs, UPI IDs, PAN, and Aadhaar.
   - **Emergency Response (`EmergencyScreen`):** Offline-available India (`1930` / `cybercrime.gov.in`), UK (`0300 123 2040`), and UAE (`901` / `800 2626`) response steps.
5. **Unit Tests**
   - `RiskEngineParityTest.kt` and `UrlAndPrivacyTest.kt` covering protective OTP advice, credential harvesting, recruitment advance-fee fraud, URL phishing heuristics, UPI QR payloads, and PII redaction.
