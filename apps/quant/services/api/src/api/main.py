from collections.abc import AsyncIterator
from contextlib import AsyncExitStack, asynccontextmanager

from fastapi import FastAPI

from api.container import Container
from api.http_errors import register_exception_handlers
from api.modules.auth.manager import create_authenticator
from api.modules.backtests.router import router as backtesting_router
from api.modules.brokers.manager import Brokers
from api.modules.configuration.router import router as configuration_router
from api.modules.deployments.router import router as paper_trading_router
from api.modules.health.router import router as health_router
from api.modules.market_history.router import router as market_router
from api.modules.papers.router import router as papers_router
from api.modules.strategies.router import router as strategies_router
from api.modules.trained_models.router import router as models_router
from api.modules.users.router import router as users_router
from api.modules.watchlist.router import router as watchlist_router
from api.settings import Settings
from api.tables import load_tables
from data_sources.manager import DataSources
from persistence.db.manager import create_database
from persistence.storage.manager import create_store
from portable.strategies.registry import StrategyRegistry


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Settings()
    load_tables()
    database = create_database(settings.database_backend)
    store = create_store(settings.storage_backend)
    try:
        # Vendor clients register on ``resources`` and are closed on shutdown.
        async with AsyncExitStack() as resources:
            data_sources = DataSources.discover(store, resources)
            app.state.container = Container(
                settings=settings,
                database=database,
                store=store,
                data_sources=data_sources,
                brokers=Brokers.discover(resources),
                strategies=StrategyRegistry(),
                authenticator=create_authenticator(settings.auth_backend),
            )
            yield
    finally:
        await database.dispose()


def create_app() -> FastAPI:
    app = FastAPI(title="Bayes Broker", lifespan=lifespan)
    register_exception_handlers(app)
    for router in (
        health_router,
        users_router,
        configuration_router,
        strategies_router,
        market_router,
        watchlist_router,
        papers_router,
        models_router,
        backtesting_router,
        paper_trading_router,
    ):
        app.include_router(router)
    return app
