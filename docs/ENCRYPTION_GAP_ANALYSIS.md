# CyberSaathi Encryption Gap Analysis (Baseline vs E2EE)

| Workflow | Baseline (`34bdbae`) | Gap Identified | Target Remediation |
|---|---|---|---|
| Anonymous message/URL/QR check | Server-visible transient processing (`POST /api/v1/analyses/*`) | Raw text transmitted over HTTP to FastAPI | **Phase E2:** Move default execution 100% client-side (`localEngine`); zero network transmission |
| Saved assessment history | Plaintext columns in `saved_assessments` (`summary_en`, `redacted_preview`) | Database/cloud admins could read saved summaries | **Phase E3/E4:** Encrypt full payload client-side with `AES-256-GCM`; store ciphertext only in `encrypted_assessments` |
| Key management | No user content keys | No key separation from auth | **Phase E3:** User-controlled passphrase/recovery key (`PBKDF2-SHA-256` + `AES-256-GCM`), never sent to server |
| Multi-device sync | Not implemented | No device enrolment/revocation | **Phase E4:** `user_devices`, `encrypted_key_envelopes`, `device_revocations`, `/api/v1/sync/*` |
| Local storage | None (memory only) | No offline encrypted history | **Phase E3:** Encrypted IndexedDB vault (`cs_encrypted_vault`) |
