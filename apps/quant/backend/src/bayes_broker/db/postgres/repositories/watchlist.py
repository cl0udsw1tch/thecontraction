from collections.abc import Sequence
from typing import override

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.db.postgres.tables import tracked_tickers
from bayes_broker.watchlist.errors import TickerAlreadyTrackedError
from bayes_broker.watchlist.models import TrackedTicker
from bayes_broker.watchlist.repository import WatchlistRepository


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
