<p align="center">
  <img src="apps/web/public/brand/cybersaathi-logo.png" alt="CyberSaathi Kingfisher Logo" width="140" />
</p>

# CyberSaathi

[Release candidate and remaining gates](docs/RELEASE_5.md) · [Feature parity](docs/FEATURE_PARITY.md)

**Check the scam. Keep your privacy.**  
*Review messages locally and choose what to save.*  
**Malayalam:** *തട്ടിപ്പുകൾ തിരിച്ചറിയാം. സ്വകാര്യത സംരക്ഷിക്കാം.*

CyberSaathi is a privacy-first consumer cybersecurity and digital safety platform built for Web (`Next.js`), Native Android (`Kotlin` + `Jetpack Compose`), and REST API (`FastAPI`), with English and Malayalam interfaces and four additional regional quick checks.

---

## Trying the release candidate

Open **Personal safety tools** to review a conversation, check a payment or practise spotting scams. **Ask a trusted person** encrypts only the text you approve. Supply the key separately using a trusted channel. The optional web vault sync and community contributions require configured services.

[Browser extension](apps/extension/README.md) · [Testing protocol](docs/CONSUMER_TESTS.md) · [Sharing and sync](docs/EXCHANGE.md) · [Community reporting](docs/COMMUNITY.md)

## Ecosystem Architecture

```mermaid
flowchart LR
    User["Consumer (Web / Android)"] --> LocalEngine["On-Device Risk Engine (TS / Kotlin)"]
    User --> LocalOCR["On-Device OCR (ML Kit + Tesseract Mal)"]
    User --> Vault["Encrypted Local Vault (WebCrypto / Android Keystore)"]
    User -. "Optional Explicit Opt-In" .-> API["Central REST API (FastAPI)"]
    API --> PyEngine["Python Reference Risk Engine"]
    API --> Intel["Threat Intel (Web Risk / VirusTotal / URLhaus)"]
    API --> ZK["Zero-Knowledge Sync Store (PostgreSQL)"]
```

---

## Application Screenshots (Live Web Build)

| Home & Scam Checker | Critical Assessment Result |
|---|---|
| ![CyberSaathi Web Home](docs/screenshots/web-home.png) | ![CyberSaathi Assessment Result](docs/screenshots/web-assessment.png) |

| Saathi Privacy Check | Digital Emergency Centre |
|---|---|
| ![CyberSaathi Privacy Check](docs/screenshots/web-privacy-check.png) | ![CyberSaathi Emergency Centre](docs/screenshots/web-emergency.png) |

---

## Repository Structure

```text
cybersaathi/
├── apps/
│   ├── web/                # Consumer Web App & PWA (Next.js App Router, TypeScript, Tailwind, next-intl)
│   └── android/            # Native Android App (Kotlin, Jetpack Compose, Material 3, Keystore, CameraX, Tesseract4Android)
├── services/
│   └── api/                # Central REST API (FastAPI, Pydantic v2, SQLAlchemy, Alembic, Pytest)
├── packages/
│   ├── design-tokens/      # Shared CyberSaathi color, typography, and spacing tokens
│   ├── api-contracts/      # Shared OpenAPI / JSON schema contracts
│   ├── localisation/       # Shared translation dictionaries (en, ml)
│   └── shared-types/       # Shared TypeScript domain types
├── database/
│   └── migrations/         # Alembic database migrations
├── knowledge-base/         # Curated country-specific safety & recovery guides (India, UK, UAE)
├── tests/                  # Integration, E2E, security, and accessibility tests
└── docs/                   # Architecture, Threat Model, Privacy, Risk Engine, Acceptance Reports
```

---

## Quick Start (Local Development)

### 1. Backend API (`services/api`)

```powershell
cd services/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs`.

### 2. Web Application (`apps/web`)

```powershell
cd apps/web
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

### 3. Native Android Application (`apps/android`)

Open `apps/android` in Android Studio (AGP `8.7.3`, JDK `17`, `minSdk = 26`, `targetSdk = 35`) or download the latest CI-built `app-debug.apk` (`CyberSaathi-Android-Debug` artifact) from GitHub Actions.

### 4. Running Tests

```powershell
# Backend unit & API tests
cd services/api
pytest

# Web typecheck, unit tests & production build
cd apps/web
npm.cmd run typecheck
npm.cmd test
npm.cmd run build

# Android lint, unit tests & APK assembly
cd apps/android
./gradlew lintDebug testDebugUnitTest assembleDebug
```

---

## Key Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [Native Android Architecture](docs/ANDROID_ARCHITECTURE.md)
- [Privacy Architecture](docs/PRIVACY_ARCHITECTURE.md)
- [Risk Assessment Engine](docs/RISK_ENGINE.md)
- [Threat Model](docs/THREAT_MODEL.md)
- [Implementation Status](IMPLEMENTATION_STATUS.md)
- [Phase 3.4 Closed Beta Readiness](docs/PHASE_3_4_ACCEPTANCE.md)
- [Android Physical Device Test Plan](docs/ANDROID_DEVICE_TEST_PLAN.md)

## Core Principles

- **Privacy by design:** Anonymous checks execute locally by default and are not retained on the server.
- **No fabricated certainty:** CyberSaathi never guarantees a message or website is safe; `risk_level` is separated from `confidence`.
- **Honest coverage:** Missing intelligence sources and OCR limitations are disclosed explicitly.
- **Accessible & multilingual:** Built for English and Malayalam (`Noto Sans Malayalam`) with Saathi Simple Mode and offline TTS verification.
