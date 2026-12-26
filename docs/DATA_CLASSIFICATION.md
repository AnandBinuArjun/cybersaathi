# CyberSaathi Data Classification Policy

| Class | Category | Examples | Required Protection |
|---|---|---|---|
| **Class A** | Highly Sensitive Private Content | Submitted messages, screenshots, OCR text, QR payloads, private URLs, scan history, risk details, evidence files, AI conversations, security answers | **Local-only by default**; **Client-side E2EE (`AES-256-GCM`)** before any cloud sync or persistent storage |
| **Class B** | Private Account Information | Display names, personal preferences, language/accessibility preferences | Minimise; encrypt in client-side encrypted profile envelope where synced |
| **Class C** | Operational Metadata | Account UUID (`owner_id`), device UUID, request ID, timestamps, ciphertext byte size, sync version, rate-limit counters | Minimise, restrict access, encrypt at rest, never store plaintext Class A content |
| **Class D** | Public Information | Emergency recovery guides, official helplines (1930, 159, 901), educational articles, public advisories | Transport encryption (TLS), integrity/editorial review |
