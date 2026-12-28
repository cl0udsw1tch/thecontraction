"""FastAPI dependencies for market: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep

from .service import MarketHistoryService


def get_market_history_service(container: ContainerDep) -> MarketHistoryService:
    return MarketHistoryService(container.historical_sources)


MarketHistoryServiceDep = Annotated[MarketHistoryService, Depends(get_market_history_service)]
