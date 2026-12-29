# Architecture decisions

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

These decisions explain the current implementation. Revisit them when changing how data moves between the clients and service.

## ADR-001 · One modular API

FastAPI routes share SQLAlchemy models, migrations and authentication. Keeping these modules in one service simplifies local development. Changes to shared middleware require regression tests across public, anonymous and authenticated routes.

## ADR-002 · Local analysis with a separate server path

The default web checker runs in the browser. Applications calling the analysis API submit content to the service. The API holds temporary results in memory with a default 30-minute lifetime and requires a separate token for retrieval or deletion. A restart can lose these results.

## ADR-003 · Explainable risk and confidence

Deterministic rules work without a paid model. Risk describes warning signs. Confidence describes the evidence supporting the assessment. Clients can differ, so [parity tests](docs/CROSS_PLATFORM_PARITY.md) use shared examples.

## ADR-004 · Two database environments

SQLite supports local development. Staging and production require PostgreSQL with psycopg. Run migrations explicitly in deployed environments. CI checks both migration paths.

## ADR-005 · Separate keys for separate purposes

The web vault wraps one content key for passphrase and recovery access. Manual transfers use a new key per copy. Android keeps its own local vault. This limits what a transfer key can open and makes separate delivery essential.

## ADR-006 · Atomic web restore

IndexedDB v3 commits metadata, records and the rollback snapshot together. A revision check rejects stale previews. Older clients cannot safely replace the upgraded storage layer.

[System map](docs/ARCHITECTURE.md) · [Recovery guide](docs/VAULT_RECOVERY.md)
