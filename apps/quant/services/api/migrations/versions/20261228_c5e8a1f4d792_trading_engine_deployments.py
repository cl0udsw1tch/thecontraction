"""trading engine deployments

Deployments are run by the trading engine instead of a broker hosting the strategy:
an account mode (paper or live), the data source the chains come from, an optional
broker (``vendor`` renamed; empty means the engine's default), a replay window, progress,
a stop request, and the engine's claim (``claimed_by``, ``lease_expires_at``,
``attempts``). ``engine_handle`` and the ``stopping`` status go (a stop is a request the
engine acts on), ``completed`` arrives (a paper replay reaching its end), ``stopped_at``
becomes ``finished_at``, and results get their own table. The configured paper trading
vendor goes: the trading engine's ``DEFAULT_BROKER`` replaces it.

Deployments from before have no data source and were never runnable (every broker was
planned), so unfinished ones are failed, with an empty data source.

Revision ID: c5e8a1f4d792
Revises: 8d41f2b7c6e3
Create Date: 2026-12-28 21:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "c5e8a1f4d792"
down_revision: str | Sequence[str] | None = "8d41f2b7c6e3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_OLD_STATUSES = ("pending", "running", "stopping", "stopped", "failed")
_NEW_STATUSES = ("pending", "running", "completed", "stopped", "failed")
_CLAIMABLE = "status IN ('pending', 'running')"


def _status_check(statuses: Sequence[str]) -> str:
    return "status IN ({})".format(", ".join(f"'{status}'" for status in statuses))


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
    op.execute(
        "UPDATE deployments SET status = 'failed', stopped_at = now(), "
        "error = 'Created before the trading engine; not runnable' "
        "WHERE status IN ('pending', 'running', 'stopping')"
    )
    op.drop_constraint(op.f("ck_deployments_deployment_status"), "deployments", type_="check")
    op.create_check_constraint(
        op.f("ck_deployments_deployment_status"), "deployments", _status_check(_NEW_STATUSES)
    )
    op.alter_column("deployments", "vendor", new_column_name="broker", nullable=True)
    op.alter_column("deployments", "stopped_at", new_column_name="finished_at")
    op.drop_column("deployments", "engine_handle")
    op.add_column(
        "deployments",
        sa.Column("account_mode", sa.String(length=32), server_default="paper", nullable=False),
    )
    op.alter_column("deployments", "account_mode", server_default=None)
    op.create_check_constraint(
        op.f("ck_deployments_account_mode"), "deployments", "account_mode IN ('paper', 'live')"
    )
    op.add_column(
        "deployments",
        sa.Column("data_source", sa.String(length=64), server_default="", nullable=False),
    )
    op.alter_column("deployments", "data_source", server_default=None)
    op.add_column("deployments", sa.Column("start_date", sa.Date(), nullable=True))
    op.add_column("deployments", sa.Column("end_date", sa.Date(), nullable=True))
    op.create_check_constraint(
        op.f("ck_deployments_date_range"), "deployments", "end_date > start_date"
    )
    op.add_column(
        "deployments", sa.Column("progress", sa.Float(), server_default="0", nullable=False)
    )
    op.create_check_constraint(
        op.f("ck_deployments_progress_fraction"), "deployments", "progress >= 0 AND progress <= 1"
    )
    op.add_column(
        "deployments",
        sa.Column("stop_requested_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column("deployments", sa.Column("claimed_by", sa.String(length=255), nullable=True))
    op.add_column(
        "deployments", sa.Column("lease_expires_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "deployments", sa.Column("attempts", sa.Integer(), server_default="0", nullable=False)
    )
    op.create_index(
        op.f("ix_deployments_claimable"),
        "deployments",
        ["account_mode", "created_at"],
        postgresql_where=sa.text(_CLAIMABLE),
    )
    op.create_table(
        "deployment_results",
        sa.Column("deployment_id", sa.Uuid(), nullable=False),
        sa.Column("total_return", sa.Double(), nullable=True),
        sa.Column("cagr", sa.Double(), nullable=True),
        sa.Column("sharpe_ratio", sa.Double(), nullable=True),
        sa.Column("sortino_ratio", sa.Double(), nullable=True),
        sa.Column("max_drawdown", sa.Double(), nullable=True),
        sa.Column("win_rate", sa.Double(), nullable=True),
        sa.Column("total_orders", sa.Integer(), nullable=True),
        sa.Column("extra_statistics", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("equity_curve", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("fills", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["deployment_id"],
            ["deployments.id"],
            name=op.f("fk_deployment_results_deployment_id_deployments"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("deployment_id", name=op.f("pk_deployment_results")),
    )
    op.drop_column("app_configuration", "paper_trading_vendor")


def downgrade() -> None:
    op.add_column(
        "app_configuration",
        sa.Column("paper_trading_vendor", sa.String(length=64), nullable=True),
    )
    op.drop_table("deployment_results")
    op.drop_index(
        op.f("ix_deployments_claimable"),
        table_name="deployments",
        postgresql_where=sa.text(_CLAIMABLE),
    )
    for column in ("attempts", "lease_expires_at", "claimed_by", "stop_requested_at"):
        op.drop_column("deployments", column)
    op.drop_constraint(op.f("ck_deployments_progress_fraction"), "deployments", type_="check")
    op.drop_column("deployments", "progress")
    op.drop_constraint(op.f("ck_deployments_date_range"), "deployments", type_="check")
    op.drop_column("deployments", "end_date")
    op.drop_column("deployments", "start_date")
    op.drop_column("deployments", "data_source")
    op.drop_constraint(op.f("ck_deployments_account_mode"), "deployments", type_="check")
    op.drop_column("deployments", "account_mode")
    op.add_column("deployments", sa.Column("engine_handle", sa.String(length=255), nullable=True))
    op.alter_column("deployments", "finished_at", new_column_name="stopped_at")
    # Deployments without a broker ran on the engine's default, the simulated paper account.
    op.execute("UPDATE deployments SET broker = 'paper' WHERE broker IS NULL")
    op.alter_column("deployments", "broker", new_column_name="vendor", nullable=False)
    _rename_not_null("deployments", "broker", "vendor")
    op.execute("UPDATE deployments SET status = 'stopped' WHERE status = 'completed'")
    op.drop_constraint(op.f("ck_deployments_deployment_status"), "deployments", type_="check")
    op.create_check_constraint(
        op.f("ck_deployments_deployment_status"), "deployments", _status_check(_OLD_STATUSES)
    )
