# What the service can see

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

A browser encrypts the selected assessment before a manual transfer. The API still uses identifiers, timing and envelope metadata to store and return it.

| Record | Visible fields or values | Purpose |
| --- | --- | --- |
| Encrypted assessment | `id`, `owner_id`, `client_object_id` | Associate an object with an account and client entry |
| Encryption envelope | `iv_b64`, `aad_b64`, `encryption_format_version` | Interpret the encrypted payload |
| Storage and sync | `ciphertext_size_bytes`, `sync_version`, `created_at`, `updated_at`, `deleted` | Size, ordering and deletion state |
| Registered device | Device name, platform, public key when present, enrolment, sync and revocation times | Device lifecycle |
| Community report | Category, UTC month and pseudonymous contributor tag | Monthly deduplication and grouped counts |

Associated data is visible. Avoid putting personal details in identifiers or device names. Account services and network infrastructure may also observe request timing and addresses. Access, retention and log settings require deployment review.

[Vault models](../services/api/app/db/zk_models.py) · [Community model](../services/api/app/api/v1/community.py) · [Data flow inventory](DATA_FLOW_INVENTORY.md)
