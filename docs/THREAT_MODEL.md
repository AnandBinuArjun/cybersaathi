# CyberSaathi Threat Model (Phase 1)

## Assets Protected
- User-submitted suspicious messages, URLs, and QR payloads (may contain PII, OTPs, or private links).
- Ephemeral assessment results and access tokens.
- API availability and rate-limit integrity.

## Key Threats & Mitigations
| Threat | Mitigation |
|---|---|
| **Result Enumeration (IDOR)** | Ephemeral `assessment_id` requires a high-entropy `access_token` (`X-Assessment-Token` header or query token) for `GET` and `DELETE`. |
| **SSRF via URL Checker** | URL parser rejects non-`http`/`https` schemes, loopback (`127.0.0.1`, `::1`, `localhost`), private RFC1918/ULA ranges, link-local (`169.254.0.0/16` cloud metadata), and `.local`/`.internal` hostnames. Phase 1 performs static/reputation checks without fetching arbitrary remote bodies. |
| **Prompt Injection in User Content** | All submitted text is treated as untrusted data; deterministic rules operate on pattern matching without executing embedded instructions. |
| **Sensitive Data Leakage in Logs** | Structured logger never logs request bodies, raw messages, URLs with query tokens, OTPs, or card numbers. |
| **Abuse / DoS** | Input length limits (e.g., 10,000 chars for messages, 2,048 chars for URLs) and per-IP sliding-window rate limiting. |
| **Auto-Execution of QR Payloads** | QR checker decodes and displays payload safely as text/metadata; never auto-opens URLs or initiates UPI/payment intents. |
