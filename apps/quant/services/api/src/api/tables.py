"""Every table the API's database holds, gathered onto the shared ``MetaData``."""

import importlib
import pkgutil
from pathlib import Path

from api import modules


def load_tables() -> None:
    """Import each feature's ``postgres.py``: the API's ``modules.<feature>`` and the
    ``trained_models``, ``backtest_jobs`` and ``deployment_jobs`` packages. Then all tables
    are in ``metadata``, foreign keys between features resolve and every entity is
    mapped. Call before opening the database or running migrations. Idempotent."""
    for info in pkgutil.iter_modules(modules.__path__):
        if any((Path(root) / info.name / "postgres.py").is_file() for root in modules.__path__):
            importlib.import_module(f"api.modules.{info.name}.postgres")
    importlib.import_module("trained_models.postgres")
    importlib.import_module("backtest_jobs.postgres")
    importlib.import_module("deployment_jobs.postgres")
