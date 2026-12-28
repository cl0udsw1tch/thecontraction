"""FastAPI dependencies for watchlist: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from persistence.db.interface import scope

from . import postgres
from .service import WatchlistService


def get_watchlist_service(container: ContainerDep) -> WatchlistService:
    return WatchlistService(scope(container.database, postgres.repository))


WatchlistServiceDep = Annotated[WatchlistService, Depends(get_watchlist_service)]
