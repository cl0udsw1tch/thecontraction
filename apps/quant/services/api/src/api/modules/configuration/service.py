from api.modules.users.models import UserId
from persistence.db.interface import TransactionScope

from .models import AppConfiguration
from .repository import ConfigurationRepository
from .schemas import ConfigurationWrite


class ConfigurationService:
    def __init__(self, repository: TransactionScope[ConfigurationRepository]) -> None:
        self._repository = repository

    async def get(self) -> AppConfiguration:
        async with self._repository() as repository:
            return await repository.get()

    async def replace(self, new: ConfigurationWrite, updated_by: UserId) -> AppConfiguration:
        async with self._repository() as repository:
            configuration = await repository.get()
            configuration.replace(
                default_initial_cash=new.default_initial_cash, updated_by=updated_by
            )
        return configuration
