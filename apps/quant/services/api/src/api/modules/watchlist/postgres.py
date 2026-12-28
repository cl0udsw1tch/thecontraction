"""Postgres tables and repository for watchlist."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, Uuid, delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from api.modules.watchlist.errors import TickerAlreadyTrackedError
from api.modules.watchlist.models import TrackedTicker
from api.modules.watchlist.repository import WatchlistRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import mapper_registry, metadata
from persistence.db.postgres.transaction import session_of

tracked_tickers: Final = Table(
    "tracked_tickers",
    metadata,
    Column("symbol", String(16), primary_key=True),
    Column("added_by_id", Uuid, ForeignKey("users.id", ondelete="SET NULL")),
    Column("added_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
)

mapper_registry.map_imperatively(TrackedTicker, tracked_tickers)


class PostgresWatchlistRepository(WatchlistRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def all(self) -> Sequence[TrackedTicker]:
        statement = select(TrackedTicker).order_by(tracked_tickers.c.symbol)
        return (await self._session.scalars(statement)).all()

    @override
    async def add(self, ticker: TrackedTicker) -> TrackedTicker:
        self._session.add(ticker)
        try:
            await self._session.flush()
        except IntegrityError as error:
            # The primary key is the race-free duplicate check.
            raise TickerAlreadyTrackedError(f"{ticker.symbol} is already tracked") from error
        return ticker

    @override
    async def remove(self, symbol: str) -> bool:
        statement = (
            delete(tracked_tickers)
            .where(tracked_tickers.c.symbol == symbol)
            .returning(tracked_tickers.c.symbol)
        )
        return (await self._session.scalars(statement)).first() is not None


def repository(transaction: Transaction) -> WatchlistRepository:
    return PostgresWatchlistRepository(session_of(transaction))
