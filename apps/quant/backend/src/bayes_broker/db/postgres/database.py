from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import override

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from bayes_broker.db.interface import Database, UnitOfWork

from .repositories.backtesting import PostgresBacktestRepository
from .repositories.configuration import PostgresConfigurationRepository
from .repositories.health import PostgresHealthRepository
from .repositories.models import PostgresModelRepository
from .repositories.paper_trading import PostgresPaperTradingRepository
from .repositories.papers import PostgresPaperRepository
from .repositories.users import PostgresUserRepository
from .repositories.watchlist import PostgresWatchlistRepository
from .tables import map_entities


class PostgresUnitOfWork:
    """Implements ``db.interface.UnitOfWork`` (structurally; its members are read-only there)."""

    def __init__(self, session: AsyncSession) -> None:
        self.users = PostgresUserRepository(session)
        self.configuration = PostgresConfigurationRepository(session)
        self.backtests = PostgresBacktestRepository(session)
        self.paper_trading = PostgresPaperTradingRepository(session)
        self.health = PostgresHealthRepository(session)
        self.watchlist = PostgresWatchlistRepository(session)
        self.papers = PostgresPaperRepository(session)
        self.models = PostgresModelRepository(session)


class PostgresDatabase(Database):
    """Owns the connection pool and hands out units of work."""

    def __init__(self, url: str) -> None:
        map_entities()
        self._engine = create_async_engine(url, pool_pre_ping=True)
        # Entities leave the unit of work and are serialized after commit, so they
        # must keep their loaded state rather than expire.
        self._sessions = async_sessionmaker(self._engine, expire_on_commit=False)

    @override
    @asynccontextmanager
    async def unit_of_work(self) -> AsyncIterator[UnitOfWork]:
        async with self._sessions() as session, session.begin():
            yield PostgresUnitOfWork(session)

    @override
    async def dispose(self) -> None:
        await self._engine.dispose()
