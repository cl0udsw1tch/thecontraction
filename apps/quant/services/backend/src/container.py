from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request

from modules.algorithm_catalog.service import AlgorithmCatalog
from modules.auth.interface import Authenticator
from modules.db.interface import Database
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


def get_container(request: Request) -> Container:
    container = request.app.state.container
    if not isinstance(container, Container):
        raise RuntimeError("Application container is not initialised")
    return container


ContainerDep = Annotated[Container, Depends(get_container)]
