"""FastAPI dependencies for market: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep

from .service import MarketService


def get_market_service(container: ContainerDep) -> MarketService:
    return MarketService(container.vendors)


MarketServiceDep = Annotated[MarketService, Depends(get_market_service)]
