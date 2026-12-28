from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import override

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from modules.db.interface import Database, Transaction

from .schema import load_feature_tables
from .transaction import PostgresTransaction


class PostgresDatabase(Database):
    """Owns the connection pool and hands out transactions."""

    def __init__(self, url: str) -> None:
        load_feature_tables()
        self._engine = create_async_engine(url, pool_pre_ping=True)
        # Entities leave the transaction and are serialized after commit, so they
        # must keep their loaded state rather than expire.
        self._sessions = async_sessionmaker(self._engine, expire_on_commit=False)

    @override
    @asynccontextmanager
    async def transaction(self) -> AsyncIterator[Transaction]:
        async with self._sessions() as session, session.begin():
            yield PostgresTransaction(session)

    @override
    async def dispose(self) -> None:
        await self._engine.dispose()
