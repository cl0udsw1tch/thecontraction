from core.plugins import discover, select
from persistence import db

from .interface import Database, DatabasePlugin


def create_database(backend: str) -> Database:
    """Build the database plugin selected by ``DATABASE_BACKEND``."""
    return select(discover(db, DatabasePlugin), backend, "database").factory()
