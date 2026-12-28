from typing import override

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.health.repository import HealthRepository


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
