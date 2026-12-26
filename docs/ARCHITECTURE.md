# CyberSaathi Architecture

## Overview
CyberSaathi is structured as a maintainable monorepo with a **modular monolith** backend (`services/api`) and a Next.js App Router frontend (`apps/web`), sharing design tokens, API contracts, and localisation dictionaries via `packages/`.

## System Components (Phase 1)
1. **Consumer Web App (`apps/web`):**
   - Next.js App Router, TypeScript (strict), Tailwind CSS, `next-intl` (`en`, `ml`), Lucide icons.
   - Public landing page with embedded functional Scam Checker, Assessment Result view, and Digital Emergency Centre.
2. **Central REST API (`services/api`):**
   - FastAPI + Pydantic v2 + SQLAlchemy 2.0.
   - Modules:
     - `app/core/`: Config, structured JSON logging (PII-safe), rate limiting, security headers.
     - `app/engines/risk_engine.py`: Deterministic, versioned rule engine (`v1.0.0`) with PII redaction and prompt-injection isolation.
     - `app/engines/url_checker.py`: URL normalisation, SSRF validation, punycode/IDN checks, lookalike brand detection, shortener detection, and pluggable reputation adapters.
     - `app/engines/qr_checker.py`: QR payload parser (UPI, URL, Wi-Fi, vCard, SMS/tel, plain text) and safety preview.
     - `app/services/emergency.py`: Curated, region-specific recovery checklists and verified official contacts for India, UK, and UAE.
     - `app/services/ephemeral_store.py`: Short-lived, token-gated storage for anonymous assessments with immediate user-triggered deletion.

## Data Flow (Anonymous Scam Check)
1. User submits message, URL, or QR payload from `apps/web` (no registration required).
2. API validates input size/format and enforces per-IP rate limiting.
3. Sensitive PII (OTPs, cards, phone numbers, emails, Aadhaar/PAN-like patterns) is detected and redacted before any logging or downstream processing.
4. Deterministic risk engine evaluates indicators, separates `risk_level` from `confidence`, and generates plain-language summaries + protective actions in the requested language (`en` or `ml`).
5. Result is stored ephemerally in memory/cache with a cryptographic access token (`access_token`) and short TTL (30 minutes).
6. User views the result, can switch explanation language ("Explain in Malayalam"), or immediately delete the result via `DELETE /api/v1/analyses/{id}`.
