# Supabase database setup

Use [bootstrap.sql](bootstrap.sql) only for a new installation with no existing CyberSaathi schema. This snapshot wraps the PostgreSQL output from Alembic through revision `b194ac810612` in an isolated schema. Review it against the migration history before applying. The install deliberately fails if the schema exists. Subsequent upgrades should use Alembic with the same schema search path.

The expected result is 23 tables with row security enabled, including the migration marker. Leave the schema outside the Data API and keep the browser roles unprivileged. The initial configuration is closed. It does not provide a login for the application server.

Before enabling authenticated traffic, configure a separate runtime role with scoped policies and a session pooler connection. Test isolation using two disposable accounts, including exports and deletion. Do not use the owner role, an administrative key or a shared public schema as a shortcut. Keep database credentials only in server secrets. The public guidance service must remain independent of database credentials.
