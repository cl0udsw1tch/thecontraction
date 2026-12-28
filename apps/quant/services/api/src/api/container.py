from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request

from api.modules.auth.interface import Authenticator
from api.modules.brokers.manager import Brokers
from api.settings import Settings
from data_sources.manager import DataSources
from persistence.db.interface import Database
from persistence.storage.interface import ObjectStore
from portable.strategies.registry import StrategyRegistry


@dataclass(frozen=True, slots=True)
class Container:
    """Application-lifetime dependencies, built once at startup from the plugins
    selected in settings."""

    settings: Settings
    database: Database
    store: ObjectStore
    data_sources: DataSources
    brokers: Brokers
    strategies: StrategyRegistry
    authenticator: Authenticator


def get_container(request: Request) -> Container:
    container = request.app.state.container
    if not isinstance(container, Container):
        raise RuntimeError("Application container is not initialised")
    return container


ContainerDep = Annotated[Container, Depends(get_container)]
