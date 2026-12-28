from bayes_broker.storage.interface import ObjectStore, StoragePlugin

from .settings import load_settings
from .store import S3Store


def _create() -> ObjectStore:
    return S3Store(load_settings())


PLUGIN = StoragePlugin(key="s3", name="Amazon S3", factory=_create)
