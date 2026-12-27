# CyberSaathi Architecture

## Overview
CyberSaathi is structured as a maintainable monorepo combining:
- **Local-First Consumer Clients:** Next.js App Router PWA (`apps/web`) and Native Kotlin + Jetpack Compose Android App (`apps/android`).
- **Modular Monolith Backend (`services/api`):** FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Alembic + PostgreSQL.
- **Shared Contracts & Tokens (`packages/`):** Design tokens, API contracts, localisation dictionaries (`en`, `ml`), and shared TypeScript types.

## System Component Diagram

```mermaid
flowchart TB
    subgraph Clients["Consumer Clients (Local-First)"]
        Web["apps/web (Next.js PWA + WebCrypto Vault + Tesseract.js)"]
        Android["apps/android (Kotlin Compose + Keystore Vault + ML Kit + Tesseract4Android)"]
    end

    subgraph Backend["services/api (FastAPI Modular Monolith)"]
        Routes["API v1 Routes + ZK Vault Routes"]
        Engine["Deterministic Risk Engine + URL/QR Checkers"]
        Redactor["PII Redaction & Prompt-Injection Isolation"]
        Intel["Threat Intel Adapters (Web Risk, VirusTotal, URLhaus)"]
        Auth["Supabase JWT Verification"]
    end

    subgraph Storage["Persistence"]
        IDB["Browser IndexedDB (AES-256-GCM Ciphertext)"]
        SQLite["Android SQLite v3 (Keystore AES-256-GCM Ciphertext)"]
        PG["PostgreSQL (ZK Ciphertext + Auth Metadata)"]
    end

    Web --> IDB
    Android --> SQLite
    Web -. "Balanced / Cloud Mode" .-> Routes
    Routes --> Redactor --> Engine
    Routes --> Intel
    Routes --> Auth
    Routes --> PG
```

## Anonymous Scam Check Sequence

```mermaid
sequenceDiagram
    actor U as User
    participant C as Client (Web / Android)
    participant E as Local Risk Engine
    participant V as Encrypted Local Vault

    U->>C: Paste message / URL / QR / Screenshot
    C->>C: Detect & mask PII locally (OTP, Phone, Aadhaar, UPI)
    C->>E: Evaluate rules & context (Offline / Private Mode)
    E-->>C: Return risk_level, confidence, indicators, actions
    C-->>U: Display bilingual explanation (en / ml)
    opt Explicit User Save
        U->>C: Tap "Save to Vault"
        C->>V: Encrypt payload with AES-256-GCM & persist locally
    end
```

## Web Interface Preview

![CyberSaathi Home Interface](screenshots/web-home.png)
