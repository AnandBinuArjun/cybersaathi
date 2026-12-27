# CyberSaathi Privacy & Vault Architecture

## Processing Modes

```mermaid
flowchart LR
    Input["User Input (Message / URL / QR / Screenshot)"] --> Policy{"Privacy Mode Policy"}
    Policy -- "PRIVATE (Default)" --> Local["On-Device Analysis + Local OCR + Encrypted Vault"]
    Policy -- "BALANCED" --> Rep["Local Analysis + Opt-In External Reputation"]
    Policy -- "CLOUD_ASSISTED" --> Redact["PII Redaction + Explicit Review -> Optional Cloud AI"]
```

## Central Processing Policy (`apps/web/src/lib/privacy/`)
- **PRIVATE (Default):** Local message/URL/QR analysis, local knowledge assistant, and AES-256-GCM encrypted IndexedDB vault. All external reputation, Cloud AI, and cloud sync calls are blocked by `privacyPolicy.ts`.
- **BALANCED:** Enables optional external URL reputation lookup and encrypted cloud sync.
- **CLOUD_ASSISTED:** Enables optional redacted Cloud AI after explicit user consent.

## Web Envelope Encryption & Recovery (`apps/web/src/lib/vault/vaultService.ts`)

```mermaid
flowchart TB
    Pass["User Passphrase"] --> PBKDF1["PBKDF2-SHA-256 (600,000 iters)"] --> Wrap1["Passphrase-Wrapped MCK"]
    Rec["256-bit Recovery Key"] --> PBKDF2["PBKDF2-SHA-256"] --> Wrap2["Recovery-Wrapped MCK"]
    MCK["Random 256-bit Master Content Key"] --> GCM["AES-256-GCM (96-bit IV + AAD)"]
    Assessment["Assessment + Private Notes"] --> GCM --> Store["IndexedDB / Optional ZK Sync"]
```

1. A random 256-bit **Master Content Key (MCK)** is generated in the browser.
2. `MCK` is wrapped with `PBKDF2-SHA-256` (600,000 iterations) of the user's passphrase (`passphraseWrappedMck`).
3. The same `MCK` is wrapped with `PBKDF2-SHA-256` of a 256-bit random **Recovery Key** (`recoveryWrappedMck`).
4. Every saved assessment is encrypted with `AES-256-GCM` (random 96-bit IV + AAD) using `MCK` before storage in IndexedDB or upload to `/api/v1/vault/objects`.
5. Auto-lock clears `MCK` from memory on timeout (`60s`, `300s`, `900s`) or immediately on backgrounding (`0s`).

## Privacy Check Screenshot

![Saathi Privacy Check](screenshots/web-privacy-check.png)
