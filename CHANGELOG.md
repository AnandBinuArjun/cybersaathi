# Changelog

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

[Current status](IMPLEMENTATION_STATUS.md) · [Release checklist](docs/RELEASE_5.md)

## Android 0.5.0-rc.2 · Internal candidate

- Updated compile and target SDK to 36, Android Gradle Plugin to 8.11.1 and Gradle to 8.13. Added native alignment checks and API 36 instrumentation.
- Added transactional web restore, previous-vault recovery and an offline English and Malayalam checker.
- Expanded online application export and deletion. Deletion now requires explicit confirmation and leaves the sign-in identity in place.
- Included database migrations in the API image and added PostgreSQL container checks.

[RC2 changes](https://github.com/AnandBinuArjun/cybersaathi/pull/3) · [Local setup corrections](https://github.com/AnandBinuArjun/cybersaathi/pull/2)

## Unreleased · Android 0.5.0-rc.1

- Added synthetic detection diagnostics and a voluntary web usability questionnaire.
- Added encrypted family messages, manually selected web vault transfers and aggregate category reporting.
- Added Android multi-image review, a Manifest V3 extension, Hindi, Kannada, Tamil and Telugu quick checks, and Android release bundle workflows.
- Public signing and publication have not occurred.

## Unreleased · Android 0.4.0-beta.2

- Added English and Malayalam conversation review, UPI field previews, five exercises and two dated advisories.
- Added optional local Android reminders, editable text shares and OCR removal.
- Changed OCR activation, offline voice selection and Android emulator setup. CI signs internal artifacts with development keys only.

## [0.2.0] - 2026-12-26
### Added
- Reengineered modular risk engine (`normalisation.py`, `language_detector.py`, `context_analyser.py`, `evidence_aggregator.py`, `confidence_engine.py`, `rules/*`) with sentence-level context & negation handling.
- Added evaluation framework (`services/api/evaluation/`) and 13-item multilingual regression corpus (`en`, `ml`, `manglish`, `mixed`).
- Added privacy-filtered threat intelligence orchestrator (`services/api/app/intelligence/`).
- Added Screenshot OCR endpoints (`/api/v1/ocr/extract`, `/api/v1/analyses/image`), PII redaction engine (`services/api/app/services/redaction.py`), and Screenshot UI workflow.
- Added SQLAlchemy 2.0 models, Alembic migrations, Supabase JWT verification (`core/auth.py`), and cross-account isolated history/security endpoints.
- Added Saathi AI assistant (`/assistant`, `/api/v1/assistant/*`) with curated KB citations and deterministic fallback.
- Added Consumer Dashboard (`/dashboard`, `/history`, `/security-score`, `/settings`).
- Added Vitest, React Testing Library, translation key parity tests, Playwright E2E config, multi-stage `apps/web/Dockerfile`, and 4 GitHub Actions workflows.

### Fixed
- Redesigned `EphemeralAssessmentStore` to never retain raw anonymous message content in memory and added `Cache-Control: no-store` headers.
- Masked Wi-Fi passwords in QR code parsed fields.
- Fixed `apps/web` offline build by removing compile-time Google Font fetch dependency.
