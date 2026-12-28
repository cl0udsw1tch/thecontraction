"""strategies and deployments

Algorithms are now strategies and paper trading sessions are deployments:
``algorithm_key`` becomes ``strategy_key`` (backtest runs and deployments), and the
``paper_trading_sessions`` table becomes ``deployments``, with its constraints and
indexes renamed to match the naming convention. Hand-written: autogenerate would drop
and recreate instead of renaming.

Revision ID: 3a7c9e1d5b20
Revises: 583a21c020fe
Create Date: 2026-12-28 12:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "3a7c9e1d5b20"
down_revision: str | Sequence[str] | None = "583a21c020fe"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_OLD, _NEW = "paper_trading_sessions", "deployments"
# Named constraints and indexes on the table: old name -> new name.
_CONSTRAINTS = {
    f"pk_{_OLD}": f"pk_{_NEW}",
    f"fk_{_OLD}_created_by_id_users": f"fk_{_NEW}_created_by_id_users",
    f"ck_{_OLD}_positive_initial_cash": f"ck_{_NEW}_positive_initial_cash",
    f"ck_{_OLD}_paper_trading_status": f"ck_{_NEW}_deployment_status",
}
_INDEXES = {
    f"ix_{_OLD}_created_by_id": f"ix_{_NEW}_created_by_id",
    f"ix_{_OLD}_status": f"ix_{_NEW}_status",
}


def _rename_not_null_constraints(replacements: Sequence[tuple[str, str]]) -> None:
    """PostgreSQL 18+ names NOT NULL constraints ``<table>_<column>_not_null``; keep those
    names matching the renamed table and column. Earlier versions have none to rename."""
    replace = "c.conname"
    for old, new in replacements:
        replace = f"replace({replace}, '{old}', '{new}')"
    op.execute(f"""
        DO $$
        DECLARE c record; renamed text;
        BEGIN
            FOR c IN SELECT conrelid::regclass AS tbl, conname FROM pg_constraint
                     WHERE contype = 'n'
                       AND conrelid IN ('{_NEW}'::regclass, 'backtest_runs'::regclass)
            LOOP
                renamed := {replace};
                IF renamed <> c.conname THEN
                    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I',
                                   c.tbl, c.conname, renamed);
                END IF;
            END LOOP;
        END $$;
    """)


def upgrade() -> None:
    op.alter_column("backtest_runs", "algorithm_key", new_column_name="strategy_key")
    op.rename_table(_OLD, _NEW)
    op.alter_column(_NEW, "algorithm_key", new_column_name="strategy_key")
    for old, new in _CONSTRAINTS.items():
        op.execute(f'ALTER TABLE {_NEW} RENAME CONSTRAINT "{old}" TO "{new}"')
    for old, new in _INDEXES.items():
        op.execute(f'ALTER INDEX "{old}" RENAME TO "{new}"')
    _rename_not_null_constraints([(f"{_OLD}_", f"{_NEW}_"), ("_algorithm_key_", "_strategy_key_")])


def downgrade() -> None:
    _rename_not_null_constraints([(f"{_NEW}_", f"{_OLD}_"), ("_strategy_key_", "_algorithm_key_")])
    for old, new in _INDEXES.items():
        op.execute(f'ALTER INDEX "{new}" RENAME TO "{old}"')
    for old, new in _CONSTRAINTS.items():
        op.execute(f'ALTER TABLE {_NEW} RENAME CONSTRAINT "{new}" TO "{old}"')
    op.alter_column(_NEW, "strategy_key", new_column_name="algorithm_key")
    op.rename_table(_NEW, _OLD)
    op.alter_column("backtest_runs", "strategy_key", new_column_name="algorithm_key")
