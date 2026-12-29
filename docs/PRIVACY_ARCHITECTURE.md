# Privacy modes and vault keys

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

**Private is the default web processing mode.** Selecting an online mode permits specific actions. It does not automatically upload the local vault.

| Web capability | Private | Balanced | Cloud assisted |
| --- | --- | --- | --- |
| Local rules, OCR and encrypted history | Yes | Yes | Yes |
| External reputation and manual cloud transfer | Blocked | Available | Available |
| Cloud AI assistance | Blocked | Blocked | Available with review |

Availability also depends on deployment configuration. The browser still needs public assets, and optional models may require a download. See [mode definitions](../apps/web/src/lib/privacy/processingModes.ts) and [action checks](../apps/web/src/lib/privacy/privacyPolicy.ts).

![Processing mode choices, vault setup and lock controls](screenshots/web-settings-privacy.png)

## How the web vault opens

```mermaid
flowchart TD
    P["Passphrase and salt"] --> PK["Passphrase wrapping key"]
    R["Recovery secret and separate salt"] --> RK["Recovery wrapping key"]
    PK --> PW["Open passphrase envelope"]
    RK --> RW["Open recovery envelope"]
    PW --> M["Same master content key"]
    RW --> M
    M --> V["Encrypt or decrypt vault entries"]
    V --> I["IndexedDB records"]
```

The [vault service](../apps/web/src/lib/vault/vaultService.ts) creates a random 256-bit master key. The two wrapping keys use PBKDF2-SHA-256 with 600,000 iterations by default. The [Web Crypto helpers](../apps/web/src/lib/crypto/vaultCrypto.ts) use AES-256-GCM, a fresh 96-bit IV and authenticated context. Recovery replaces the passphrase wrapper while retaining the content key.

The provider releases the active key reference on lock. Inactivity options are one, five or fifteen minutes. The zero setting locks on backgrounding. Neither action removes exported files.

## Distinct data paths

- Android uses its own Keystore-backed local vault. Browser backup files are for the web restore path.
- A selected web record is encrypted again using a separate transfer key. The API receives ciphertext and metadata.
- A family message uses a separate key delivered by the sender. A recipient with both parts can read the message.
- Account administration, public reports and direct server analysis have different visibility rules.

[Recovery walkthrough](VAULT_RECOVERY.md) · [What the server sees](METADATA_EXPOSURE.md) · [Security limitations](SECURITY_LIMITATIONS.md)
