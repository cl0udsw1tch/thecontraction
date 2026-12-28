from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request

from modules.algorithm_catalog.service import AlgorithmCatalog
from modules.auth.interface import Authenticator
from modules.backtesters.manager import Backtesters
from modules.brokers.manager import Brokers
from modules.data_sources.manager import DataSources
from modules.db.interface import Database
from modules.storage.interface import ObjectStore
from settings import Settings


@dataclass(frozen=True, slots=True)
class Container:
    """Application-lifetime dependencies, built once at startup from the plugins
    selected in settings."""

    settings: Settings
    database: Database
    store: ObjectStore
    data_sources: DataSources
    backtesters: Backtesters
    brokers: Brokers
    algorithms: AlgorithmCatalog
    authenticator: Authenticator


def get_container(request: Request) -> Container:
    container = request.app.state.container
    if not isinstance(container, Container):
        raise RuntimeError("Application container is not initialised")
    return container


ContainerDep = Annotated[Container, Depends(get_container)]
