"""vendor keys from plugins

Revision ID: 9c2e4f1a7b3d
Revises: 57b10d98e12f
Create Date: 2026-12-01 23:10:00

Vendors are now discovered plugins, so the set of vendor keys is open-ended and
validated in the application against the installed plugins. Drop the CHECK
constraints that pinned vendor columns to a fixed list, and widen the columns.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "9c2e4f1a7b3d"
down_revision: str | Sequence[str] | None = "57b10d98e12f"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (table, column, CHECK constraint name, nullable)
_VENDOR_COLUMNS = (
    ("app_configuration", "backtest_vendor", "ck_app_configuration_backtest_vendor", False),
    (
        "app_configuration",
        "paper_trading_vendor",
        "ck_app_configuration_paper_trading_vendor",
        True,
    ),
    ("backtest_runs", "vendor", "ck_backtest_runs_backtest_vendor", False),
    (
        "paper_trading_sessions",
        "vendor",
        "ck_paper_trading_sessions_paper_trading_vendor",
        False,
    ),
)

_BACKTEST_VENDORS = (
    "quantconnect",
    "thetadata",
    "databento",
    "massive",
    "orats",
    "alpha_vantage",
    "dolthub",
    "cutemarkets",
    "options_dataset_hist",
)
_PAPER_TRADING_VENDORS = ("quantconnect", "alpaca", "interactive_brokers", "tradier", "tastytrade")


def upgrade() -> None:
    for table, column, constraint, nullable in _VENDOR_COLUMNS:
        op.drop_constraint(op.f(constraint), table, type_="check")
        op.alter_column(
            table,
            column,
            type_=sa.String(64),
            existing_type=sa.String(32),
            existing_nullable=nullable,
        )


def downgrade() -> None:
    # Fails if any row holds a vendor key outside the old fixed lists.
    for table, column, constraint, nullable in _VENDOR_COLUMNS:
        allowed = _PAPER_TRADING_VENDORS if "paper_trading" in constraint else _BACKTEST_VENDORS
        op.alter_column(
            table,
            column,
            type_=sa.String(32),
            existing_type=sa.String(64),
            existing_nullable=nullable,
        )
        values = ", ".join(f"'{value}'" for value in allowed)
        op.create_check_constraint(op.f(constraint), table, f"{column} IN ({values})")
