from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request

from api.modules.auth.interface import Authenticator
from api.settings import Settings
from database.interface import Database
from historical_data.manager import HistoricalSources
from live_data.manager import LiveSources
from object_store.interface import ObjectStore
from strategies.registry import StrategyRegistry


@dataclass(frozen=True, slots=True)
class Container:
    """Application-lifetime dependencies, built once at startup from the plugins
    selected in settings."""

    settings: Settings
    database: Database
    store: ObjectStore
    historical_sources: HistoricalSources
    live_sources: LiveSources
    strategies: StrategyRegistry
    authenticator: Authenticator


def get_container(request: Request) -> Container:
    container = request.app.state.container
    if not isinstance(container, Container):
        raise RuntimeError("Application container is not initialised")
    return container


ContainerDep = Annotated[Container, Depends(get_container)]
