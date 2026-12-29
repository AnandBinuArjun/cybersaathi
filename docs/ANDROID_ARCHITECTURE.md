# Native Android app

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

[Open the Android project](../apps/android) in Android Studio. The application ID is `com.cybersaathi.app`. The beta variant adds `.beta` and uses development signing.

| Build setting | Value | Definition |
| --- | --- | --- |
| Minimum Android | 8.0 / API 26 | [Application Gradle file](../apps/android/app/build.gradle.kts) |
| Compile and target SDK | 36 | [Application Gradle file](../apps/android/app/build.gradle.kts) |
| JDK and Gradle | 17 and 8.13 | [Wrapper properties](../apps/android/gradle/wrapper/gradle-wrapper.properties) |
| Android Gradle Plugin | 8.11.1 | [Version catalogue](../apps/android/gradle/libs.versions.toml) |

| First launch | Home after onboarding |
| --- | --- |
| ![Language choice on the Android 16 emulator](screenshots/onboarding.webp) | ![Private Mode on the Android 16 emulator](screenshots/android.webp) |

See the [small-screen findings](ACCESSIBILITY_REPORT.md) for the two layout issues visible in these captures.

## Entry points

```mermaid
flowchart TD
    A["Launcher, widget, shortcut or tile"] --> M["MainActivity"]
    B["Sharesheet text or image"] --> M
    M --> O{"Onboarding complete?"}
    O -->|No| L["Language and initial preferences"]
    L --> H["Compose home"]
    O -->|Yes| H
    H --> R["Review a share or start a check"]
    H --> S["Safety tools and emergency guidance"]
    H --> V["Unlock local history"]
    R --> E["Risk explanation and next steps"]
```

[MainActivity](../apps/android/app/src/main/java/com/cybersaathi/app/MainActivity.kt) coordinates incoming shares, theme, preferences and locking. [Feature screens](../apps/android/app/src/main/java/com/cybersaathi/app/features) use Kotlin domain logic and local repositories. Share review starts from an explicit user action.

## Screenshot review

```mermaid
flowchart TD
    A["Selected or shared image"] --> B["Validate type and dimensions"]
    B --> C["Prepare orientation and contrast"]
    C --> D{"Recognition language"}
    D -->|Latin text| E["ML Kit"]
    D -->|Malayalam| F["Optional Tesseract model"]
    D -->|Mixed| G["Mixed language recognition"]
    E --> H["Review and correct text"]
    F --> H
    G --> H
    H --> I["Check text or inspect redactions"]
```

The [OCR package](../apps/android/app/src/main/java/com/cybersaathi/app/data/ocr) includes model installation and validation. The [model checklist](MALAYALAM_OCR_VERIFICATION.md) explains how to test interrupted downloads. Review image masks manually before exporting.

## Vault lifecycle

```mermaid
stateDiagram-v2
    [*] --> Locked
    Locked --> Authenticating: Request unlock
    Authenticating --> Locked: Cancel or fail
    Authenticating --> Unlocked: Device authorises access
    Unlocked --> Locked: Lock, background or timeout
    Unlocked --> RecordError: Cannot open a record
    RecordError --> Locked: Close vault
```

The [database](../apps/android/app/src/main/java/com/cybersaathi/app/data/local/CyberSaathiDatabase.kt) uses schema v4. The [vault repository](../apps/android/app/src/main/java/com/cybersaathi/app/data/repositories/AndroidVaultRepository.kt) coordinates local data with [Android Keystore](../apps/android/app/src/main/java/com/cybersaathi/app/core/security/AndroidVaultManager.kt). The activity applies `FLAG_SECURE` while the vault is unlocked. Browser vault sync is a separate feature.

[Sharing](SMART_SHARE.md) · [Permissions](ANDROID_PERMISSIONS.md) · [Migration evidence](VAULT_MIGRATION_VERIFICATION.md) · [Hardware checks](ANDROID_DEVICE_TEST_PLAN.md)
