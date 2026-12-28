"""Pseudonymous monthly category votes."""
from alembic import op
import sqlalchemy as sa

revision = "b194ac810612"
down_revision = "8c05f7dcf3de"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "community_contributions",
        sa.Column("month", sa.String(7), primary_key=True),
        sa.Column("category", sa.String(20), primary_key=True),
        sa.Column("contributor", sa.String(64), primary_key=True),
    )


def downgrade():
    op.drop_table("community_contributions")
