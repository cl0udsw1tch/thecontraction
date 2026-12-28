from collections.abc import Sequence

from api.modules.market_history.service import normalize_ticker
from api.modules.users.models import UserId
from persistence.db.interface import TransactionScope

from .errors import TickerNotTrackedError
from .models import TrackedTicker
from .repository import WatchlistRepository


class WatchlistService:
    def __init__(self, repository: TransactionScope[WatchlistRepository]) -> None:
        self._repository = repository

    async def all(self) -> Sequence[TrackedTicker]:
        async with self._repository() as repository:
            return await repository.all()

    async def track(self, symbol: str, added_by: UserId) -> TrackedTicker:
        ticker = TrackedTicker(symbol=normalize_ticker(symbol), added_by_id=added_by)
        async with self._repository() as repository:
            return await repository.add(ticker)

    async def untrack(self, symbol: str) -> None:
        normalized = normalize_ticker(symbol)
        async with self._repository() as repository:
            removed = await repository.remove(normalized)
        if not removed:
            raise TickerNotTrackedError(f"{normalized} is not tracked")
