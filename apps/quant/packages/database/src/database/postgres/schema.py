"""What every feature's Postgres tables share: one ``MetaData`` (Alembic migrations are
generated from it), the registry that maps entities onto tables, and column helpers.

Entities stay plain dataclasses that know nothing about SQLAlchemy. Each feature, in
whichever service or package owns it, defines its tables and maps its entities
imperatively in its own ``postgres.py``; the service loads them all (``load_tables``).
"""

from typing import Final

from sqlalchemy import Column, DateTime, MetaData, Table, func
from sqlalchemy.orm import registry

from .types import enum_column

__all__ = [
    "VENDOR_KEY_LENGTH",
    "created_at_column",
    "enum_column",
    "mapper_registry",
    "metadata",
    "reference_table",
]

# Deterministic constraint names so Alembic autogenerate produces stable diffs.
metadata: Final = MetaData(
    naming_convention={
        "ix": "ix_%(column_0_label)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
        "pk": "pk_%(table_name)s",
    }
)

mapper_registry: Final = registry(metadata=metadata)

# Vendor keys come from plugins, so they're plain strings: adding a vendor needs no
# migration. They're validated against the discovered plugins by the services.
VENDOR_KEY_LENGTH: Final = 64


def created_at_column() -> Column[object]:
    return Column("created_at", DateTime(timezone=True), server_default=func.now(), nullable=False)


def reference_table(name: str, *key: Column[object]) -> None:
    """Declare a table that another service's feature owns, by its key columns alone, so
    foreign keys into it resolve in a process that doesn't load that feature. No-op once
    the table is defined; a process that loads the owner must load it first."""
    if name not in metadata.tables:
        Table(name, metadata, *key)
