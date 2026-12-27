# CyberSaathi Implementation Status

Last Updated: 2026-12-27 (Phase 3.4)

```mermaid
flowchart LR
    P1["Phase 0-1.5: Core Engine & Privacy"] --> P2["Phase 2-2.8: Web PWA, E2EE Vault & OCR"]
    P2 --> P3["Phase 3.0-3.3: Native Android MVP & Hardening"]
    P3 --> P4["Phase 3.4: Malayalam OCR, Vault v3 & Beta"]
```

Status Legend:
- `Not started` | `In progress` | `Implemented` | `Verified` | `Requires Device Test`

## Backend & Web Platform (`services/api` + `apps/web`)

| Component | Status | Notes |
|---|---|---|
| Monorepo, `.gitignore`, `apps/web/Dockerfile`, `docker-compose.yml` | Verified | Multi-stage Next.js standalone build; generated artefacts excluded |
| Modular Risk Engine (`normalisation`, `language_detector`, `context_analyser`, `rules/*`, `confidence_engine`) | Verified | Backend `pytest` & Frontend `vitest` passing |
| Confirmed false-positive regressions (`en`, `ml`, `manglish`, `mixed`) | Verified | Protective OTP advice & ordinary job talk do not trigger false critical alerts |
| Zero-raw-retention `EphemeralAssessmentStore` + WebCrypto Encrypted Vault (`IndexedDB`) | Verified | Crash-safe restoration, auto-lock, recovery kit, and `/history` |
| Threat Intelligence Adapters (`google_web_risk`, `virustotal`, `urlhaus`) + Privacy Filter | Verified | Honest `NOT_CONFIGURED` / `SKIPPED_FOR_PRIVACY` states |
| PostgreSQL / Alembic Migrations & Supabase JWT Auth | Verified | `Backend CI`, `Frontend CI`, `E2E CI`, `Security Checks` passing |

## Native Android Platform (`apps/android`)

| Component | Status | Notes |
|---|---|---|
| Android CI (`lintDebug`, `testDebugUnitTest`, `assembleDebug`) | Verified | Passing on `9f897dc` (`113,184,236` bytes debug APK + SHA-256) |
| Typed Navigation (`AppDestination`), Emergency Shortcut & Sharesheet Review | Implemented | Direct Emergency navigation, `shareEventId` deduplication |
| On-Device Screenshot OCR (`ML Kit` + `Tesseract4Android 4.9.0` Malayalam) | Implemented | User-consented ~4.2 MB `mal.traineddata` download + SHA-256 check |
| Screenshot Privacy Check (`RedactionCanvas`, `RedactionPreviewCard`, `RedactionExporter`) | Implemented | Blocks empty exports; flattened PNG preview + confirmation before Sharesheet |
| Keystore AES-256-GCM SQLite v3 Vault + `BiometricPrompt` + `FLAG_SECURE` | Implemented | `resolved`, `risk_level`, `category`, notes encrypted inside payload |
| Offline Voice (`OfflineVoiceManager`), `IncidentFollowUpScreen`, `BetaFeedbackCard` | Implemented | Simple Mode TTS checks offline voice availability; PII-masked offline feedback |
| Quick Settings Tile, Home Screen Widget & App Shortcuts | Implemented | `CyberSaathiTileService` (`TileServiceCompat`), `CyberSaathiWidgetProvider`, `shortcuts.xml` |
| Physical Device Matrix Testing (Samsung, Pixel, OnePlus, Xiaomi) | Requires Device Test | See [ANDROID_DEVICE_TEST_PLAN.md](docs/ANDROID_DEVICE_TEST_PLAN.md) |
