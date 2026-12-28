"""Every table the API's database holds, gathered onto the shared ``MetaData``."""

import importlib
import pkgutil
from pathlib import Path

import modules


def load_tables() -> None:
    """Import each feature's ``postgres.py`` (the API's ``modules.<feature>`` and the
    ``trained_models`` package), so all tables are in ``metadata``, foreign keys between
    features resolve and every entity is mapped. Call before opening the database or
    running migrations. Idempotent."""
    for info in pkgutil.iter_modules(modules.__path__):
        if any((Path(root) / info.name / "postgres.py").is_file() for root in modules.__path__):
            importlib.import_module(f"modules.{info.name}.postgres")
    importlib.import_module("trained_models.postgres")
