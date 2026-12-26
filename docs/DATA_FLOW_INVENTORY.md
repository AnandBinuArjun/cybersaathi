# CyberSaathi Data Flow Inventory

Last Updated: 2026-12-26

## 1. Anonymous Scam Checking (Target: Local-Only Processing)
- **Before E2EE Redesign:** `ScamChecker.tsx` sent raw message text, URLs, and QR payloads to `POST /api/v1/analyses/*` on FastAPI (`services/api`), which processed them transiently in memory and returned a token-gated ephemeral result.
- **After Phase E2 Redesign:**
  - **Message, URL, QR, and reviewed Screenshot text** execute **100% locally in the browser** via `apps/web/src/lib/localEngine/`.
  - **Zero bytes** of anonymous user input are transmitted to CyberSaathi servers or third-party providers by default.
  - **Language switching** (`en` ↔ `ml`) happens locally on-device.

## 2. Saved Assessment History (Target: End-to-End Encrypted)
- **Before E2EE Redesign:** `POST /api/v1/history` stored `redacted_preview`, `summary_en`, `risk_level`, and `category` in plaintext SQLite/PostgreSQL columns.
- **After Phase E3/E4 Redesign:**
  - Assessments are encrypted client-side with **Web Crypto API `AES-256-GCM`** before upload to `/api/v1/vault/objects` or local IndexedDB storage.
  - Server stores only opaque `encrypted_payload`, `iv`, `encryption_format_version`, and operational metadata (`owner_id`, `created_at`, `deleted_at`).

## 3. External Threat Intelligence & Cloud AI (Target: Explicit Opt-In Only)
- Never invoked automatically or silently.
- Private auth/reset/internal URLs are blocked by `privacy_filter.py` (`SKIPPED_FOR_PRIVACY`).
- Cloud AI / external reputation lookups require explicit user permission and are disabled in **CyberSaathi Private Mode**.
