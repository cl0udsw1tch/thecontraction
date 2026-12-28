from collections.abc import Sequence
from typing import Protocol

from .models import TrackedTicker


class WatchlistRepository(Protocol):
    """Storage operations for tracked tickers. Each database plugin implements this."""

    async def all(self) -> Sequence[TrackedTicker]: ...

    async def add(self, ticker: TrackedTicker) -> TrackedTicker:
        """Raise ``TickerAlreadyTrackedError`` if the symbol is already tracked."""
        ...

    async def remove(self, symbol: str) -> bool:
        """Whether a ticker was removed."""
        ...
