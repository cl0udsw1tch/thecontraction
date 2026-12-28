from bayes_broker.db.interface import Database, DatabasePlugin

from .database import PostgresDatabase
from .settings import load_settings


def _create() -> Database:
    return PostgresDatabase(str(load_settings().database_url))


PLUGIN = DatabasePlugin(key="postgres", name="PostgreSQL", factory=_create)
