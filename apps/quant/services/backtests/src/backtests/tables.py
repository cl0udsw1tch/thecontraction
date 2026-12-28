"""The tables this service uses, on the shared ``MetaData``."""

import importlib

from sqlalchemy import Column, Uuid

from persistence.db.postgres.schema import reference_table


def load_tables() -> None:
    """Map the backtest runs. Call before opening the database. Idempotent."""
    # Runs record who queued them; users belong to the API, so only their key is declared.
    reference_table("users", Column("id", Uuid, primary_key=True))
    importlib.import_module("backtest_runs.postgres")
