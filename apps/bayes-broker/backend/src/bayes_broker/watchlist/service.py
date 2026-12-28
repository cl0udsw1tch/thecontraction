from collections.abc import Sequence

from bayes_broker.db.interface import UnitOfWorkFactory
from bayes_broker.market.service import normalize_ticker
from bayes_broker.users.models import UserId

from .errors import TickerNotTrackedError
from .models import TrackedTicker


class WatchlistService:
    def __init__(self, unit_of_work: UnitOfWorkFactory) -> None:
        self._unit_of_work = unit_of_work

    async def all(self) -> Sequence[TrackedTicker]:
        async with self._unit_of_work() as uow:
            return await uow.watchlist.all()

    async def track(self, symbol: str, added_by: UserId) -> TrackedTicker:
        ticker = TrackedTicker(symbol=normalize_ticker(symbol), added_by_id=added_by)
        async with self._unit_of_work() as uow:
            return await uow.watchlist.add(ticker)

    async def untrack(self, symbol: str) -> None:
        normalized = normalize_ticker(symbol)
        async with self._unit_of_work() as uow:
            removed = await uow.watchlist.remove(normalized)
        if not removed:
            raise TickerNotTrackedError(f"{normalized} is not tracked")
