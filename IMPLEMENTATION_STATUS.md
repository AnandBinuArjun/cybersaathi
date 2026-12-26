# CyberSaathi Implementation Status

Last Updated: 2026-12-26

Status Legend:
- `Not started` | `In progress` | `Implemented` | `Tested` | `Blocked` | `Requires external configuration`

## Phase 0 & 1.5 — Architecture, Build, Detection & Privacy

| Component | Status | Notes |
|---|---|---|
| Monorepo, `.gitignore`, `apps/web/Dockerfile`, `docker-compose.yml` | Implemented | Multi-stage Next.js standalone build; generated artefacts excluded |
| Modular Risk Engine (`normalisation`, `language_detector`, `context_analyser`, `rules/*`, `evidence_aggregator`, `confidence_engine`) | Tested | 12/12 backend unit/regression tests passing |
| Confirmed false-positive regressions (`en`, `ml`, `manglish`, `mixed`) | Tested | Protective OTP advice & ordinary job talk do not trigger false critical alerts |
| Zero-raw-retention `EphemeralAssessmentStore` + `Cache-Control: no-store` | Tested | Language switching works from evidence codes without raw text retention |
| Evaluation Framework (`evaluation/metrics.py`, `regression_corpus.json`) | Tested | 100% precision/recall on 13-item regression fixture; 500+ human-reviewed corpus planned |
| Threat Intelligence Adapters (`google_web_risk`, `virustotal`, `urlhaus`) + Privacy Filter | Tested | Honest `NOT_CONFIGURED` / `SKIPPED_FOR_PRIVACY` states |
| QR Code Safety Checker (UPI, URL, Wi-Fi password masked, vCard, Text) | Tested | Never auto-executes or retains Wi-Fi passwords |

## Phase 2 — OCR, Persistence, Auth, Dashboard & Saathi AI

| Component | Status | Notes |
|---|---|---|
| PII Redaction Engine (`redaction.py`) | Tested | Masks OTP, Phone, Email, Card, UPI, Aadhaar, PAN, Auth links |
| Screenshot OCR Pipeline (`POST /ocr/extract`, `POST /analyses/image`, UI workflow) | Implemented | Signature/size validation tested; Tesseract binary optional on host |
| PostgreSQL / SQLAlchemy Schema & Alembic Migrations | Tested | `upgrade head` -> `downgrade base` -> `upgrade head` verified |
| Supabase JWT Auth (`core/auth.py`) & Saved History Isolation | Tested | Fails with `503` when unconfigured; cross-account isolation verified |
| Consumer Dashboard (`/dashboard`, `/history`, `/security-score`, `/settings`) | Implemented | Honest anonymous mode; interactive 9-item self-reported checklist |
| Saathi AI (`/assistant`, `assistant_routes.py`, `kb_articles.json`) | Tested | Deterministic KB-cited fallback verified; Ollama optional |
| GitHub Actions CI (`.github/workflows/*.yml`) & Playwright E2E spec | Implemented | Ready for CI execution |
