# CyberSaathi E2EE & Security Limitations

1. **Browser JavaScript Delivery Trust:** Web-based E2EE relies on the integrity of JavaScript served by the application host. A compromised web server or malicious browser extension could access unlocked in-memory keys. High-assurance users should prefer signed native mobile releases.
2. **Recovery Key Loss:** If a user loses access to all authorised devices and their recovery key, CyberSaathi cannot recover their encrypted data. There is no administrative backdoor.
3. **Optional External Services:** When a user explicitly opts in to Cloud AI or external URL reputation lookup, the submitted domain or redacted snippet leaves the E2EE boundary and is subject to that external provider's privacy policy.
4. **Backup Expiry:** Deleted active encrypted objects are removed immediately from primary storage and marked with sync tombstones, but historical infrastructure backups expire according to backup retention schedules rather than instantaneously.
5. **Independent Review:** This implementation uses standard Web Crypto API (`AES-256-GCM`, `PBKDF2-SHA-256`) and has not yet undergone a formal third-party cryptographic audit.
