# Architectural & Engineering Decisions (ADR Log)

## ADR-001: Modular Monolith for Initial Backend
- **Context:** CyberSaathi requires REST APIs, risk assessment, threat intelligence adapters, emergency guides, and later AI/workers.
- **Decision:** Build `services/api` as a FastAPI modular monolith with clear domain modules (`analyses`, `risk_engine`, `url_checker`, `qr_checker`, `emergency`, `privacy`).
- **Rationale:** Avoids premature distributed-systems overhead while keeping clean module boundaries for future extraction.

## ADR-002: Zero-Retention Ephemeral Anonymous Assessments
- **Context:** Users must be able to check suspicious messages without registering, while protecting privacy.
- **Decision:** Anonymous submissions are processed in-memory and stored only as ephemeral, redaction-safe assessment results with a short-lived cryptographic token (`EPHEMERAL_RESULT_TTL_SECONDS`, default 30 min) and an explicit `DELETE /api/v1/analyses/{id}` endpoint to clear immediately. Raw user text is not persisted in database tables for anonymous checks.

## ADR-003: Deterministic Risk Engine Independent of LLMs
- **Context:** Consumer safety assessments must be transparent, explainable, and functional without paid external AI APIs.
- **Decision:** Implement a versioned deterministic rule engine (`risk_engine v1.0.0`) that separates `risk_level` (`LOW`, `CAUTION`, `SUSPICIOUS`, `HIGH`, `CRITICAL`, `INSUFFICIENT_INFO`) from `confidence` (`LOW`, `MODERATE`, `HIGH`), never guarantees safety, and reports `source_availability` honestly.

## ADR-004: Local Development Database & Tooling Compatibility
- **Context:** Docker is not installed on the current development workstation; Python 3.12 and Node 26 are available.
- **Decision:** Support SQLite (`sqlite:///./cybersaathi_dev.db`) as the zero-config local dev database while maintaining PostgreSQL + pgvector in `docker-compose.yml` and SQLAlchemy models. Use `npm.cmd` on Windows where PowerShell script execution policy blocks `npm.ps1`.
