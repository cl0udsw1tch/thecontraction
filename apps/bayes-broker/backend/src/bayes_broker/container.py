from dataclasses import dataclass

from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.auth.interface import Authenticator
from bayes_broker.db.interface import Database
from bayes_broker.fetchers.interface import DocumentFetcher
from bayes_broker.settings import Settings
from bayes_broker.storage.interface import ObjectStore
from bayes_broker.vendors.manager import VendorManager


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
