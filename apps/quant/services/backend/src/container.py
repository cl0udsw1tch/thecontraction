from dataclasses import dataclass

from modules.algorithm_catalog.service import AlgorithmCatalog
from modules.auth.interface import Authenticator
from modules.db.interface import Database
from modules.fetchers.interface import DocumentFetcher
from modules.storage.interface import ObjectStore
from modules.vendors.manager import VendorManager
from settings import Settings


@dataclass(frozen=True, slots=True)
class Container:
    """Application-lifetime dependencies, built once at startup from the plugins
    selected in settings."""

    settings: Settings
    database: Database
    store: ObjectStore
    vendors: VendorManager
    algorithms: AlgorithmCatalog
    authenticator: Authenticator
    fetcher: DocumentFetcher
