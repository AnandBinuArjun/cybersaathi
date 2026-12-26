# CyberSaathi Privacy & Vault Architecture

## Central Processing Policy (`apps/web/src/lib/privacy/`)
- **PRIVATE (Default):** Local message/URL/QR analysis, local knowledge assistant, and AES-256-GCM encrypted IndexedDB vault. All external reputation, Cloud AI, and cloud sync calls are blocked by `privacyPolicy.ts`.
- **BALANCED:** Enables optional external URL reputation lookup and encrypted cloud sync.
- **CLOUD_ASSISTED:** Enables optional redacted Cloud AI after explicit user consent.

## Envelope Encryption & Recovery (`apps/web/src/lib/vault/vaultService.ts`)
1. A random 256-bit **Master Content Key (MCK)** is generated in the browser.
2. `MCK` is wrapped with `PBKDF2-SHA-256` (600,000 iterations) of the user's passphrase (`passphraseWrappedMck`).
3. The same `MCK` is wrapped with `PBKDF2-SHA-256` of a 256-bit random **Recovery Key** (`recoveryWrappedMck`).
4. Every saved assessment is encrypted with `AES-256-GCM` (random 96-bit IV + AAD) using `MCK` before storage in IndexedDB or upload to `/api/v1/vault/objects`.
5. Auto-lock clears `MCK` from memory on timeout (`60s`, `300s`, `900s`) or immediately on backgrounding (`0s`).
