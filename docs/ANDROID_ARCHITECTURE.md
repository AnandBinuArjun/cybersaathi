# CyberSaathi Native Android Architecture

<p align="center">
  <img src="../apps/web/public/brand/apple-touch-icon.png" alt="CyberSaathi Kingfisher Symbol" width="96" />
</p>

## Overview
`apps/android` (`com.cybersaathi.app`) is a native Kotlin + Jetpack Compose + Material 3 application following Clean Architecture + MVVM (`core/`, `domain/`, `data/`, `features/`), targeting Android 8.0+ (`minSdk = 26`, `compileSdk = 35`, `targetSdk = 35`).

## Module & Navigation Flow

```mermaid
flowchart TB
    Main["MainActivity (FragmentActivity + FLAG_SECURE + Auto-Lock)"] --> Shell["MainAppShell (Typed AppDestination)"]
    Shell --> Home["HomeOverviewScreen / SimpleModeHomeScreen"]
    Shell --> Share["ShareReviewScreen (ACTION_SEND Text/URL/Image)"]
    Shell --> Scan["ScannerScreen / ScreenshotScreen / QrAndUrlScreen"]
    Shell --> Explain["SaathiExplainScreen / IncidentFollowUpScreen"]
    Shell --> Protect["BeforeYouPayScreen / PrivacyCheckScreen / EmergencyScreen"]
    Shell --> Vault["VaultScreen (VaultViewModel + BiometricPrompt)"]
    Shell --> Privacy["PrivacyDashboardScreen & SettingsScreen"]
    Quick["Quick Settings Tile / Home Widget / App Shortcuts"] --> Main
```

## Screenshot OCR & Privacy Redaction Pipeline

```mermaid
flowchart LR
    Input["Photo Picker / Sharesheet URI"] --> Val["ImageValidator (MIME & Dimensions)"]
    Val --> Prep["ImagePreprocessor (EXIF + Rotate + Contrast)"]
    Prep --> Factory{"OcrEngineFactory"}
    Factory -- "English / Manglish" --> MLKit["ML Kit Latin OCR"]
    Factory -- "Malayalam" --> Tess["MalayalamOcrEngine (Tesseract4Android tessdata_fast)"]
    Factory -- "Mixed" --> Mixed["MixedLanguageOcrEngine"]
    MLKit & Tess & Mixed --> Editor["RedactionCanvas (Auto PII Boxes + Manual Draw + Undo/Redo)"]
    Editor --> Export["RedactionExporter (Flattened Opaque PNG + FileProvider)"]
```

## Encrypted Local Vault State Machine

```mermaid
stateDiagram-v2
    [*] --> LOCKED
    LOCKED --> AUTHENTICATING: User taps Unlock (BiometricPrompt / PIN)
    AUTHENTICATING --> LOADING: Authentication succeeded
    AUTHENTICATING --> LOCKED: Cancelled / Failed
    LOADING --> UNLOCKED: Decrypted records loaded (FLAG_SECURE ON)
    LOADING --> EMPTY: 0 records
    LOADING --> KEY_UNAVAILABLE: KeyPermanentlyInvalidatedException
    LOADING --> RECORD_ERROR: AEADBadTagException
    UNLOCKED --> LOCKED: Manual Lock / Background onStop() / Inactivity Timeout
```

## Key Architectural Guarantees
1. **Local-First by Default:** `RiskEngine.kt` and `UrlAnalyser.kt` execute offline on-device in Kotlin, maintaining parity with Python (`services/api`) and TypeScript (`apps/web`).
2. **Android Sharesheet (`ACTION_SEND`):** Handles `text/plain` and `image/*` URIs via `ShareReviewScreen` with `shareEventId` deduplication so repeated shares work and rotation never replays old shares.
3. **Minimum Permissions:** Never requests `READ_SMS`, `READ_CALL_LOG`, `QUERY_ALL_PACKAGES`, `BIND_ACCESSIBILITY_SERVICE`, or background location. `CAMERA` is requested only for live QR scanning.
4. **Encrypted Local Storage:** Uses `Android Keystore` (`AES/GCM/NoPadding`) + SQLite v3 (`CyberSaathiDatabase`) where `risk_level`, `category`, `resolved`, notes, and assessment payloads remain encrypted.
