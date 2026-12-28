from collections.abc import Sequence

from api.modules.brokers.manager import Brokers
from api.modules.users.models import UserId
from core.plugins import VendorKey, VendorOption
from persistence.db.interface import TransactionScope

from .errors import VendorUnavailableError
from .models import AppConfiguration
from .repository import ConfigurationRepository
from .schemas import ConfigurationWrite, VendorOptionsRead, VendorRead


class ConfigurationService:
    def __init__(
        self,
        repository: TransactionScope[ConfigurationRepository],
        brokers: Brokers,
    ) -> None:
        self._repository = repository
        self._brokers = brokers

    async def get(self) -> AppConfiguration:
        async with self._repository() as repository:
            return await repository.get()

    async def replace(self, new: ConfigurationWrite, updated_by: UserId) -> AppConfiguration:
        paper_trading_vendor = (
            None
            if new.paper_trading_vendor is None
            else _require_available(new.paper_trading_vendor, self._brokers.options())
        )
        async with self._repository() as repository:
            configuration = await repository.get()
            configuration.replace(
                paper_trading_vendor=paper_trading_vendor,
                default_initial_cash=new.default_initial_cash,
                updated_by=updated_by,
            )
        return configuration

    def vendor_options(self) -> VendorOptionsRead:
        return VendorOptionsRead(
            paper_trading=[VendorRead.model_validate(v) for v in self._brokers.options()],
        )


def _require_available(key: str, options: Sequence[VendorOption]) -> VendorKey:
    option = next((option for option in options if option.key == key), None)
    if option is None:
        raise VendorUnavailableError(f"Unknown vendor {key!r} for this capability")
    # Planned vendors are listed so the UI can show what's coming, but selecting one
    # would make every later run fail, so reject it up front.
    if not option.implemented:
        raise VendorUnavailableError(f"{option.name} is not available yet")
    return option.key
