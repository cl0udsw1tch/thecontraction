"""What every feature's Postgres tables share: one ``MetaData`` (Alembic migrations are
generated from it), the registry that maps entities onto tables, and column helpers.

Entities stay plain dataclasses that know nothing about SQLAlchemy. Each feature
defines its tables and maps its entities imperatively in its own ``postgres.py``.
"""

import importlib
import pkgutil
from pathlib import Path
from typing import Final

from sqlalchemy import Column, DateTime, MetaData, func
from sqlalchemy.orm import registry

import modules

from .types import enum_column

__all__ = [
    "VENDOR_KEY_LENGTH",
    "created_at_column",
    "enum_column",
    "load_feature_tables",
    "mapper_registry",
    "metadata",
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


def load_feature_tables() -> None:
    """Import every ``modules.<feature>.postgres``, so all tables are in ``metadata``
    (foreign keys between features resolve) and every entity is mapped. Idempotent."""
    for info in pkgutil.iter_modules(modules.__path__):
        if any((Path(root) / info.name / "postgres.py").is_file() for root in modules.__path__):
            importlib.import_module(f"modules.{info.name}.postgres")
