# CyberSaathi Metadata Exposure Disclosure

The backend zero-knowledge storage layer (`/api/v1/vault/*`, `/api/v1/sync/*`, `/api/v1/devices/*`) never receives plaintext Class A content or user decryption keys.

| Server-Visible Field | Table | Operational Purpose |
|---|---|---|
| `id` (UUID) | All vault tables | Unique record identifier for sync & deletion |
| `owner_id` (UUID) | Vault & device tables | Ownership enforcement (prevent cross-account access) |
| `encryption_format_version` | `encrypted_assessments` | Client compatibility & future algorithm migration (`v1`) |
| `ciphertext_size_bytes` | `encrypted_assessments` | Storage quota & payload size validation |
| `sync_version` | `encrypted_assessments` | Optimistic concurrency & conflict detection |
| `created_at` / `updated_at` / `deleted_at` | Vault tables | Sync ordering & tombstone propagation |
| `device_id` / `device_name` / `platform` / `revoked_at` | `user_devices` | User-visible device management & revocation |
