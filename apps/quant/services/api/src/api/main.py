from collections.abc import AsyncIterator
from contextlib import AsyncExitStack, asynccontextmanager

from fastapi import FastAPI

from api.container import Container
from api.http_errors import register_exception_handlers
from api.modules.auth.manager import create_authenticator
from api.modules.backtests.router import router as backtests_router
from api.modules.configuration.router import router as configuration_router
from api.modules.health.router import router as health_router
from api.modules.market_history.router import router as market_history_router
from api.modules.papers.router import router as papers_router
from api.modules.strategies.router import router as strategies_router
from api.modules.trading_jobs.router import router as trading_jobs_router
from api.modules.trained_models.router import router as trained_models_router
from api.modules.users.router import router as users_router
from api.modules.watchlist.router import router as watchlist_router
from api.settings import Settings
from api.tables import load_tables
from database.manager import create_database
from historical_data.manager import HistoricalSources
from live_data.manager import LiveSources
from object_store.manager import create_store
from strategies.registry import StrategyRegistry


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Settings()
    load_tables()
    database = create_database(settings.database_backend)
    store = create_store(settings.storage_backend)
    try:
        # Vendor clients register on ``resources`` and are closed on shutdown.
        async with AsyncExitStack() as resources:
            historical_sources = HistoricalSources.discover(store, resources)
            live_sources = LiveSources.discover(resources)
            app.state.container = Container(
                settings=settings,
                database=database,
                store=store,
                historical_sources=historical_sources,
                live_sources=live_sources,
                strategies=StrategyRegistry(),
                authenticator=create_authenticator(settings.auth_backend),
            )
            yield
    finally:
        await database.dispose()


def create_app() -> FastAPI:
    app = FastAPI(title="Quant API", lifespan=lifespan)
    register_exception_handlers(app)
    for router in (
        health_router,
        users_router,
        configuration_router,
        strategies_router,
        market_history_router,
        watchlist_router,
        papers_router,
        trained_models_router,
        backtests_router,
        trading_jobs_router,
    ):
        app.include_router(router)
    return app
