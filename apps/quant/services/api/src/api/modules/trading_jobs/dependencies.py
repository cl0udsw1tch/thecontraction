"""FastAPI dependencies for trading jobs: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from api.modules.configuration.dependencies import ConfigurationServiceDep
from database.interface import scope
from trading_jobs import postgres

from .service import TradingJobService


def get_trading_job_service(
    container: ContainerDep, configuration: ConfigurationServiceDep
) -> TradingJobService:
    return TradingJobService(
        scope(container.database, postgres.repository),
        configuration,
        container.historical_sources,
        container.live_sources,
        container.strategies,
    )


TradingJobServiceDep = Annotated[TradingJobService, Depends(get_trading_job_service)]
