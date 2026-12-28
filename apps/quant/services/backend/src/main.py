from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from container import Container
from modules.algorithm_catalog.router import router as algorithms_router
from modules.algorithm_catalog.service import AlgorithmCatalog
from modules.analysis.router import router as analysis_router
from modules.api.errors import register_exception_handlers
from modules.auth.manager import create_authenticator
from modules.backtesting.router import router as backtesting_router
from modules.configuration.router import router as configuration_router
from modules.db.manager import create_database
from modules.fetchers.manager import create_fetcher
from modules.health.router import router as health_router
from modules.market.router import router as market_router
from modules.models.router import router as models_router
from modules.paper_trading.router import router as paper_trading_router
from modules.papers.router import router as papers_router
from modules.storage.manager import create_store
from modules.users.router import router as users_router
from modules.vendors.manager import VendorManager
from modules.watchlist.router import router as watchlist_router
from settings import Settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Settings()
    database = create_database(settings.database_backend)
    store = create_store(settings.storage_backend)
    try:
        async with VendorManager.discover(store) as vendors:
            app.state.container = Container(
                settings=settings,
                database=database,
                store=store,
                vendors=vendors,
                algorithms=AlgorithmCatalog(),
                authenticator=create_authenticator(settings.auth_backend),
                fetcher=create_fetcher(settings.fetcher_backend),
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
        algorithms_router,
        analysis_router,
        market_router,
        watchlist_router,
        papers_router,
        models_router,
        backtesting_router,
        paper_trading_router,
    ):
        app.include_router(router)
    return app
