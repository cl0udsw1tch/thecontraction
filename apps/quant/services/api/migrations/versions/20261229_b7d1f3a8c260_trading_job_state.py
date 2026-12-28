"""trading job state

A live trading job saves the engine's books at each checkpoint (``state``), so a worker
that picks it up after a crash resumes instead of starting over.

Revision ID: b7d1f3a8c260
Revises: e2b6c4a9d315
Create Date: 2026-12-29 09:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "b7d1f3a8c260"
down_revision: str | Sequence[str] | None = "e2b6c4a9d315"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "trading_jobs", sa.Column("state", postgresql.JSONB(astext_type=sa.Text()), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("trading_jobs", "state")
