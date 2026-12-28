"""backtest queue

Backtest runs become a queue that backtests workers claim: ``claimed_by``,
``lease_expires_at`` and ``attempts``, and a partial index for finding the oldest
claimable run. ``vendor`` becomes ``backtester``, nullable (the worker's default), and
``engine_handle`` becomes ``backtester_handle``. The configured backtest vendor goes:
the backtests service's ``DEFAULT_BACKTESTER`` replaces it.

Runs left ``running`` by the API's old in-process tasks get an expired lease, so a
worker picks them up.

Revision ID: 8d41f2b7c6e3
Revises: 3a7c9e1d5b20
Create Date: 2026-12-28 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "8d41f2b7c6e3"
down_revision: str | Sequence[str] | None = "3a7c9e1d5b20"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# What the configuration row was seeded with; restored on downgrade.
_SEEDED_BACKTEST_VENDOR = "quantconnect"


def _rename_not_null(table: str, old: str, new: str) -> None:
    """PostgreSQL 18+ names NOT NULL constraints ``<table>_<column>_not_null``."""
    op.execute(f"""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '{table}_{old}_not_null') THEN
                ALTER TABLE {table} RENAME CONSTRAINT {table}_{old}_not_null
                    TO {table}_{new}_not_null;
            END IF;
        END $$;
    """)


def upgrade() -> None:
    op.alter_column("backtest_runs", "vendor", new_column_name="backtester", nullable=True)
    op.alter_column("backtest_runs", "engine_handle", new_column_name="backtester_handle")
    op.add_column("backtest_runs", sa.Column("claimed_by", sa.String(length=255), nullable=True))
    op.add_column(
        "backtest_runs",
        sa.Column("lease_expires_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "backtest_runs",
        sa.Column("attempts", sa.Integer(), server_default="0", nullable=False),
    )
    op.create_index(
        "ix_backtest_runs_claimable",
        "backtest_runs",
        ["created_at"],
        postgresql_where=sa.text("status IN ('queued', 'running')"),
    )
    op.execute("UPDATE backtest_runs SET lease_expires_at = now() WHERE status = 'running'")
    op.drop_column("app_configuration", "backtest_vendor")


def downgrade() -> None:
    op.add_column(
        "app_configuration",
        sa.Column(
            "backtest_vendor",
            sa.String(length=64),
            server_default=_SEEDED_BACKTEST_VENDOR,
            nullable=False,
        ),
    )
    op.alter_column("app_configuration", "backtest_vendor", server_default=None)
    op.drop_index(
        "ix_backtest_runs_claimable",
        table_name="backtest_runs",
        postgresql_where=sa.text("status IN ('queued', 'running')"),
    )
    op.drop_column("backtest_runs", "attempts")
    op.drop_column("backtest_runs", "lease_expires_at")
    op.drop_column("backtest_runs", "claimed_by")
    op.alter_column("backtest_runs", "backtester_handle", new_column_name="engine_handle")
    op.execute(
        f"UPDATE backtest_runs SET backtester = '{_SEEDED_BACKTEST_VENDOR}' "
        "WHERE backtester IS NULL"
    )
    op.alter_column("backtest_runs", "backtester", new_column_name="vendor", nullable=False)
    _rename_not_null("backtest_runs", "backtester", "vendor")
