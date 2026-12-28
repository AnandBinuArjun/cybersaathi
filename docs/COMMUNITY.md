# Community categories

The signed-in web form sends one of banking, jobs, delivery, impersonation or investments. No free text, phone numbers, payment handles or message bodies belong in a report. Authentication and HTTP infrastructure can still observe account and network metadata.

Configure COMMUNITY_DEDUP_SECRET with an independently generated high-entropy server secret of at least 32 characters. Missing configuration disables submissions. Apply the Alembic migration before serving requests. Keep the secret stable during a reporting month.

POST /api/v1/community accepts a category after explicit consent. The database records a UTC month, category and scoped pseudonymous account tag. The composite key limits each account to one vote per category per month. The next contribution clears expired months. Schedule operational cleanup during idle periods if a fixed retention deadline is required.

GET /api/v1/community returns current monthly groups with at least five distinct accounts. The threshold reduces exposure of sparse reports and does not provide mathematical anonymity. Counts are unverified. They cannot prove a person or business committed fraud. Configure abuse controls and review suppression and retention practices before wider deployment.
