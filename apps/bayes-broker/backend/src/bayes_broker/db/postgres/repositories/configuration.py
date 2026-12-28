from typing import override

from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.configuration.models import SINGLETON_ID, AppConfiguration
from bayes_broker.configuration.repository import ConfigurationRepository


class PostgresConfigurationRepository(ConfigurationRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def get(self) -> AppConfiguration:
        configuration = await self._session.get(AppConfiguration, SINGLETON_ID)
        if configuration is None:
            # The initial migration seeds this row; its absence means an unmigrated database.
            raise RuntimeError("app_configuration row is missing; run the database migrations")
        return configuration
