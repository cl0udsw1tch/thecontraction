from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from bayes_broker.algorithm_catalog.router import router as algorithms_router
from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.analysis.router import router as analysis_router
from bayes_broker.api.errors import register_exception_handlers
from bayes_broker.auth.manager import create_authenticator
from bayes_broker.backtesting.router import router as backtesting_router
from bayes_broker.configuration.router import router as configuration_router
from bayes_broker.container import Container
from bayes_broker.db.manager import create_database
from bayes_broker.fetchers.manager import create_fetcher
from bayes_broker.health.router import router as health_router
from bayes_broker.market.router import router as market_router
from bayes_broker.models.router import router as models_router
from bayes_broker.paper_trading.router import router as paper_trading_router
from bayes_broker.papers.router import router as papers_router
from bayes_broker.settings import Settings
from bayes_broker.storage.manager import create_store
from bayes_broker.users.router import router as users_router
from bayes_broker.vendors.manager import VendorManager
from bayes_broker.watchlist.router import router as watchlist_router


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
