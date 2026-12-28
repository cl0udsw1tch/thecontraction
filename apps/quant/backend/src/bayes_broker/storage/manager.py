from bayes_broker import storage
from bayes_broker.plugins import discover, select

from .interface import ObjectStore, StoragePlugin


def create_store(backend: str) -> ObjectStore:
    """Build the store plugin selected by ``STORAGE_BACKEND``."""
    return select(discover(storage, StoragePlugin), backend, "storage").factory()
