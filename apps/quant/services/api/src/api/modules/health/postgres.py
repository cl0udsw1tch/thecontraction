"""Postgres repository for health: a connectivity check."""

from typing import override

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from api.modules.health.repository import HealthRepository
from database.interface import Transaction
from database.postgres.transaction import session_of


class PostgresHealthRepository(HealthRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def ping(self) -> bool:
        try:
            await self._session.execute(text("SELECT 1"))
        except (SQLAlchemyError, OSError):
            return False
        return True


def repository(transaction: Transaction) -> HealthRepository:
    return PostgresHealthRepository(session_of(transaction))
