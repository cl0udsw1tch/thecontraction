from collections.abc import Sequence
from typing import Protocol

from .models import PaperTradingSession, PaperTradingSessionId


class PaperTradingRepository(Protocol):
    """Storage operations for paper trading sessions. Each database plugin implements this."""

    async def add(self, trading_session: PaperTradingSession) -> PaperTradingSession: ...

    async def get(self, session_id: PaperTradingSessionId) -> PaperTradingSession | None: ...

    async def get_for_update(self, session_id: PaperTradingSessionId) -> PaperTradingSession | None:
        """Read with an exclusive lock held until the unit of work ends, so concurrent
        stop requests for one session are serialized."""
        ...

    async def recent(self, limit: int, offset: int) -> Sequence[PaperTradingSession]: ...
