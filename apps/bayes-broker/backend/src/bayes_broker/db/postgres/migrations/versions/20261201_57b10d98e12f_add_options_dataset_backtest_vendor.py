"""add options dataset backtest vendor

Revision ID: 57b10d98e12f
Revises: f4c93cd10ccd
Create Date: 2026-12-01 22:20:00

Vendor columns are CHECK-constrained VARCHARs (see db.types.enum_column), so a new
BacktestVendor member means replacing those constraints. Autogenerate doesn't
detect CHECK changes, hence this hand-written revision.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "57b10d98e12f"
down_revision: str | Sequence[str] | None = "f4c93cd10ccd"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_PREVIOUS = (
    "quantconnect",
    "thetadata",
    "databento",
    "massive",
    "orats",
    "alpha_vantage",
    "dolthub",
    "cutemarkets",
)
_CURRENT = (*_PREVIOUS, "options_dataset_hist")

# (table, column) pairs constrained to BacktestVendor values.
_VENDOR_COLUMNS = (("app_configuration", "backtest_vendor"), ("backtest_runs", "vendor"))


def _replace_constraints(values: Sequence[str]) -> None:
    allowed = ", ".join(f"'{value}'" for value in values)
    for table, column in _VENDOR_COLUMNS:
        name = op.f(f"ck_{table}_backtest_vendor")
        op.drop_constraint(name, table, type_="check")
        op.create_check_constraint(name, table, f"{column} IN ({allowed})")


def upgrade() -> None:
    _replace_constraints(_CURRENT)


def downgrade() -> None:
    # Fails if any row already uses the new vendor; reassign those rows first.
    _replace_constraints(_PREVIOUS)
