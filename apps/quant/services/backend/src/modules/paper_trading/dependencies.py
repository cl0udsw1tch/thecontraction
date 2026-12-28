"""FastAPI dependencies for paper_trading: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep
from modules.configuration.dependencies import ConfigurationServiceDep
from modules.db.interface import scope

from . import postgres
from .service import PaperTradingService


def get_paper_trading_service(
    container: ContainerDep, configuration: ConfigurationServiceDep
) -> PaperTradingService:
    return PaperTradingService(
        scope(container.database, postgres.repository),
        configuration,
        container.brokers,
        container.strategies,
    )


PaperTradingServiceDep = Annotated[PaperTradingService, Depends(get_paper_trading_service)]
