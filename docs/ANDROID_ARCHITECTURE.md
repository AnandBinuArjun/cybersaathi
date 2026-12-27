# CyberSaathi Native Android Architecture

## Overview
`apps/android` is a native Kotlin + Jetpack Compose + Material 3 application following Clean Architecture + MVVM (`core/`, `domain/`, `data/`, `features/`).

## Key Architectural Guarantees
1. **Local-First by Default:** `domain/detection/RiskEngine.kt` executes offline on-device in Kotlin Coroutines, maintaining parity with Python (`services/api`) and TypeScript (`apps/web`).
2. **Android Sharesheet (`ACTION_SEND`):** Handles `text/plain` and `image/*` content URIs from messaging apps, browsers, and email clients. Shared content is always shown for explicit user review before analysis and never silently transmitted or persisted.
3. **Minimum Permissions:** Never requests `READ_SMS`, `READ_CALL_LOG`, `QUERY_ALL_PACKAGES`, `BIND_ACCESSIBILITY_SERVICE`, or background location. Camera permission is requested only when live QR scanning is selected.
4. **Encrypted Local Storage:** Uses `Android Keystore` (`AES/GCM/NoPadding`) to protect local vault keys with `BiometricPrompt` authorisation, and `android:allowBackup="false"` in `AndroidManifest.xml`.
5. **Compatibility:** `minSdk = 26` (Android 8.0 Oreo, ~95%+ active devices, full `java.time` & Keystore AES-GCM support), `compileSdk = 35`, `targetSdk = 35` (Android 15, meeting Google Play target API requirements).
