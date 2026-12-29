# Android vault migration · SQLite v4

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

The [Android database](../apps/android/app/src/main/java/com/cybersaathi/app/data/local/CyberSaathiDatabase.kt) tracks legacy entries until an authorised unlock. For browser storage, see [web recovery](VAULT_RECOVERY.md).

## Plaintext vs. Encrypted Fields

| Column | Stored Value | Purpose |
|---|---|---|
| `id` | UUID | Primary key for local lookup and deletion |
| `created_at_ms` | Epoch milliseconds | Chronological ordering without decryption |
| `risk_level` | `'ENCRYPTED'` (legacy scrubbed on unlock) | Operational schema compatibility |
| `category` | `'ENCRYPTED'` (legacy scrubbed on unlock) | Operational schema compatibility |
| `resolved` | `0` (legacy preserved until unlock) | Operational schema compatibility |
| `migration_pending` | `0` or `1` | Flags legacy v1–v3 records awaiting post-unlock re-encryption |
| `ciphertext_b64` | Base64 AES-256-GCM ciphertext | Stores `assessment`, `note`, `resolved`, `riskLevel`, `category` |
| `iv_b64` | Base64 96-bit GCM IV | Authenticated decryption nonce |

## Known Limitation for Prior v3 Upgrades
Installations that previously ran the v3 upgrade (`3a8f218`–`9f897dc`) before v4 (`CyberSaathiDatabase` v4) had legacy `resolved` columns reset to `0` if no prior backup existed; historical `resolved` values overwritten prior to v4 cannot be reconstructed without a backup. From v4 onward, `migration_pending = 1` preserves legacy `resolved` flags intact until authorised unlock.

## Verify an upgrade

```mermaid
flowchart TD
    A["Disposable v1, v2 or v3 database"] --> B["Upgrade schema and mark pending rows"]
    B --> C{"Authorised unlock?"}
    C -->|Cancelled| D["Preserve pending rows"]
    C -->|Yes| E["Re-encrypt legacy fields"]
    E --> F["Verify content and cleared migration flags"]
```

Use records with both resolved states. Check the values before upgrade and after unlock, interrupt the process and open it again. Record the source schema, app version and outcome. Never use irreplaceable evidence for migration testing.
