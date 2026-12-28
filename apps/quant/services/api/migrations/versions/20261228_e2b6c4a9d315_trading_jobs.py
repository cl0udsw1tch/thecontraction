"""trading jobs

Deployments are named for what they are: trading jobs, run by the trading worker.
``deployments`` becomes ``trading_jobs``, ``deployment_results`` becomes
``trading_job_results`` (its ``deployment_id`` becomes ``trading_job_id``), and every
constraint and index that carried the old name is renamed to what a fresh database gets.
Data is untouched.

Revision ID: e2b6c4a9d315
Revises: c5e8a1f4d792
Create Date: 2026-12-28 23:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e2b6c4a9d315"
down_revision: str | Sequence[str] | None = "c5e8a1f4d792"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _rename_names(tables: tuple[str, str], old: str, new: str) -> None:
    """Rename every constraint and standalone index of ``tables`` whose name has ``old``
    in it (replacing it with ``new``). Renaming a constraint renames its index."""
    first, second = tables
    op.execute(f"""
        DO $$
        DECLARE r record;
        BEGIN
            FOR r IN
                SELECT c.conname, c.conrelid::regclass::text AS tbl FROM pg_constraint c
                WHERE c.conrelid IN ('{first}'::regclass, '{second}'::regclass)
                  AND c.conname LIKE '%{old}%'
            LOOP
                EXECUTE format('ALTER TABLE %I RENAME CONSTRAINT %I TO %I',
                               r.tbl, r.conname, replace(r.conname, '{old}', '{new}'));
            END LOOP;
            FOR r IN
                SELECT indexname FROM pg_indexes
                WHERE schemaname = current_schema()
                  AND tablename IN ('{first}', '{second}')
                  AND indexname LIKE '%{old}%'
            LOOP
                EXECUTE format('ALTER INDEX %I RENAME TO %I',
                               r.indexname, replace(r.indexname, '{old}', '{new}'));
            END LOOP;
        END $$;
    """)


def upgrade() -> None:
    op.rename_table("deployments", "trading_jobs")
    op.rename_table("deployment_results", "trading_job_results")
    op.alter_column("trading_job_results", "deployment_id", new_column_name="trading_job_id")
    _rename_names(("trading_jobs", "trading_job_results"), "deployment", "trading_job")


def downgrade() -> None:
    op.rename_table("trading_jobs", "deployments")
    op.rename_table("trading_job_results", "deployment_results")
    op.alter_column("deployment_results", "trading_job_id", new_column_name="deployment_id")
    _rename_names(("deployments", "deployment_results"), "trading_job", "deployment")
