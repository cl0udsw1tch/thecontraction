"""FastAPI dependency wiring: builds services from the application container."""

from datetime import timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status

from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.analysis.service import AnalysisService
from bayes_broker.backtesting.service import BacktestService
from bayes_broker.configuration.service import ConfigurationService
from bayes_broker.container import Container
from bayes_broker.health.service import HealthService
from bayes_broker.market.service import MarketService
from bayes_broker.models.service import ModelService
from bayes_broker.paper_trading.service import PaperTradingService
from bayes_broker.papers.service import PaperService
from bayes_broker.users.errors import UserNotFoundError
from bayes_broker.users.models import User
from bayes_broker.users.service import UserService
from bayes_broker.watchlist.service import WatchlistService


def get_container(request: Request) -> Container:
    container = request.app.state.container
    if not isinstance(container, Container):
        raise RuntimeError("Application container is not initialised")
    return container


ContainerDep = Annotated[Container, Depends(get_container)]


def get_user_service(container: ContainerDep) -> UserService:
    return UserService(container.database.unit_of_work)


def get_configuration_service(container: ContainerDep) -> ConfigurationService:
    return ConfigurationService(container.database.unit_of_work, container.vendors)


def get_algorithm_catalog(container: ContainerDep) -> AlgorithmCatalog:
    return container.algorithms


def get_backtest_service(container: ContainerDep) -> BacktestService:
    return BacktestService(
        container.database.unit_of_work,
        container.vendors,
        container.algorithms,
        poll_interval=timedelta(seconds=container.settings.engine_poll_seconds),
    )


def get_paper_trading_service(container: ContainerDep) -> PaperTradingService:
    return PaperTradingService(
        container.database.unit_of_work, container.vendors, container.algorithms
    )


def get_health_service(container: ContainerDep) -> HealthService:
    return HealthService(container.database.unit_of_work)


def get_market_service(container: ContainerDep) -> MarketService:
    return MarketService(container.vendors)


def get_watchlist_service(container: ContainerDep) -> WatchlistService:
    return WatchlistService(container.database.unit_of_work)


def get_analysis_service(container: ContainerDep) -> AnalysisService:
    return AnalysisService(container.vendors, container.algorithms)


def get_paper_service(container: ContainerDep) -> PaperService:
    return PaperService(container.database.unit_of_work, container.store, container.fetcher)


def get_model_service(container: ContainerDep) -> ModelService:
    return ModelService(container.database.unit_of_work, container.store)


UserServiceDep = Annotated[UserService, Depends(get_user_service)]
ConfigurationServiceDep = Annotated[ConfigurationService, Depends(get_configuration_service)]
AlgorithmCatalogDep = Annotated[AlgorithmCatalog, Depends(get_algorithm_catalog)]
BacktestServiceDep = Annotated[BacktestService, Depends(get_backtest_service)]
PaperTradingServiceDep = Annotated[PaperTradingService, Depends(get_paper_trading_service)]
HealthServiceDep = Annotated[HealthService, Depends(get_health_service)]
MarketServiceDep = Annotated[MarketService, Depends(get_market_service)]
WatchlistServiceDep = Annotated[WatchlistService, Depends(get_watchlist_service)]
AnalysisServiceDep = Annotated[AnalysisService, Depends(get_analysis_service)]
PaperServiceDep = Annotated[PaperService, Depends(get_paper_service)]
ModelServiceDep = Annotated[ModelService, Depends(get_model_service)]


async def get_current_user(
    request: Request, container: ContainerDep, users: UserServiceDep
) -> User:
    """The calling user, identified by the configured auth plugin."""
    user_id = await container.authenticator.authenticate(request.headers)
    if user_id is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        return await users.get(user_id)
    except UserNotFoundError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Unknown user") from None


CurrentUser = Annotated[User, Depends(get_current_user)]
