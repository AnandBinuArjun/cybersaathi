# API production qualification

This checklist separates repeatable CI evidence from live staging evidence.

## CI gates
- Install the pinned requirements from this directory.
- Run `pip-audit -r requirements.txt` and require zero unresolved advisories.
- Run `python -m pytest tests -q` from this directory so the `app` package is importable.
- Run `alembic upgrade head` against a disposable SQLite database for migration-script smoke coverage. This is not a substitute for PostgreSQL staging migration, backup, restore or rollback rehearsal.

## Live staging gates
- Use a dedicated least-privilege PostgreSQL runtime role; never use the project owner or Supabase service-role key as the app runtime identity.
- Verify CORS, TLS, JWT/JWKS validation, rate limits and request logging.
- Test two disposable users for ownership isolation, deletion, export and unauthorized cross-account requests.
- Verify backup, restore and rollback before enabling hosted account features.

Do not claim production account support based on local CI alone.
