"""FastAPI dependencies for backtesting: its service, built from the application container."""

from datetime import timedelta
from typing import Annotated

from fastapi import Depends

from container import ContainerDep
from modules.configuration.dependencies import ConfigurationServiceDep
from persistence.db.interface import scope

from . import postgres
from .service import BacktestService


def get_backtest_service(
    container: ContainerDep, configuration: ConfigurationServiceDep
) -> BacktestService:
    return BacktestService(
        scope(container.database, postgres.repository),
        configuration,
        container.backtesters,
        container.strategies,
        poll_interval=timedelta(seconds=container.settings.engine_poll_seconds),
    )


BacktestServiceDep = Annotated[BacktestService, Depends(get_backtest_service)]
