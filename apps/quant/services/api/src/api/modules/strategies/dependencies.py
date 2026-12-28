"""FastAPI dependencies for strategies: the service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep

from .service import StrategyService


def get_strategy_service(container: ContainerDep) -> StrategyService:
    return StrategyService(container.historical_sources, container.strategies)


StrategyServiceDep = Annotated[StrategyService, Depends(get_strategy_service)]
