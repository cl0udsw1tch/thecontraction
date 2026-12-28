"""PostgreSQL database plugin (SQLAlchemy 2, asyncpg). Migrations live in ``migrations/``."""

from .plugin import PLUGIN

__all__ = ["PLUGIN"]
