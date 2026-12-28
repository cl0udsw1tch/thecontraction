from collections.abc import Sequence
from typing import override

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.db.postgres.tables import paper_trading_sessions
from bayes_broker.paper_trading.models import PaperTradingSession, PaperTradingSessionId
from bayes_broker.paper_trading.repository import PaperTradingRepository


class PostgresPaperTradingRepository(PaperTradingRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def add(self, trading_session: PaperTradingSession) -> PaperTradingSession:
        self._session.add(trading_session)
        await self._session.flush()
        return trading_session

    @override
    async def get(self, session_id: PaperTradingSessionId) -> PaperTradingSession | None:
        return await self._session.get(PaperTradingSession, session_id)

    @override
    async def get_for_update(self, session_id: PaperTradingSessionId) -> PaperTradingSession | None:
        return await self._session.get(PaperTradingSession, session_id, with_for_update=True)

    @override
    async def recent(self, limit: int, offset: int) -> Sequence[PaperTradingSession]:
        statement = (
            select(PaperTradingSession)
            .order_by(paper_trading_sessions.c.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return (await self._session.scalars(statement)).all()
