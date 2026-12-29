# CyberSaathi engineering guidelines

[Project overview](README.md) · [Contributor guide](CONTRIBUTING.md) · [Test commands](docs/TESTING.md)

## Engineering rules

1. **Privacy First:** Never log passwords, OTPs, auth tokens, payment details, or unredacted personal messages. Anonymous scans must not be retained by default.
2. **Honest Risk Communication:** Never guarantee a message, URL, or entity is "safe". Separate `risk_level` from `confidence`. State missing information and unavailable intelligence sources explicitly.
3. **Untrusted Input:** Treat all user-submitted messages, URLs, QR payloads, and files as untrusted data. Enforce SSRF protections on all URL handling.
4. **Localisation:** Never hardcode user-facing strings in UI components. All consumer-facing strings must be defined in `messages/en.json` and `messages/ml.json` (and synced with `packages/localisation`).
5. **Verification:** Run `pytest` (backend) and `npm.cmd run typecheck` / `npm.cmd run build` (web) after changes. Never report unverified tests as passing.
