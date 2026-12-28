# Vault Migration Verification (`CyberSaathiDatabase` v4)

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
