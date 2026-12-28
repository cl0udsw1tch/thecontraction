"""Postgres tables and repository for paper_trading."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    Uuid,
    select,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from modules.db.interface import Transaction
from modules.db.postgres.schema import (
    VENDOR_KEY_LENGTH,
    created_at_column,
    enum_column,
    mapper_registry,
    metadata,
)
from modules.db.postgres.transaction import session_of
from modules.paper_trading.models import (
    PaperTradingSession,
    PaperTradingSessionId,
    PaperTradingStatus,
)
from modules.paper_trading.repository import PaperTradingRepository

paper_trading_sessions: Final = Table(
    "paper_trading_sessions",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("algorithm_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("vendor", String(VENDOR_KEY_LENGTH), nullable=False),
    Column("engine_handle", String(255)),
    Column(
        "status",
        enum_column(PaperTradingStatus, "paper_trading_status"),
        nullable=False,
        index=True,
    ),
    Column("initial_cash", Integer, nullable=False),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("stopped_at", DateTime(timezone=True)),
    created_at_column(),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
)

mapper_registry.map_imperatively(PaperTradingSession, paper_trading_sessions)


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


def repository(transaction: Transaction) -> PaperTradingRepository:
    return PostgresPaperTradingRepository(session_of(transaction))
