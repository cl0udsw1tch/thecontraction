"""FastAPI dependencies for backtests: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from api.modules.configuration.dependencies import ConfigurationServiceDep
from backtest_runs import postgres
from persistence.db.interface import scope

from .service import BacktestService


def get_backtest_service(
    container: ContainerDep, configuration: ConfigurationServiceDep
) -> BacktestService:
    return BacktestService(
        scope(container.database, postgres.repository), configuration, container.strategies
    )


BacktestServiceDep = Annotated[BacktestService, Depends(get_backtest_service)]
