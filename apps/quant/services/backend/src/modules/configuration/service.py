from collections.abc import Sequence

from modules.db.interface import TransactionScope
from modules.users.models import UserId
from modules.vendors.interface import VendorKey
from modules.vendors.manager import VendorManager, VendorOption

from .errors import VendorUnavailableError
from .models import AppConfiguration
from .repository import ConfigurationRepository
from .schemas import ConfigurationWrite, VendorOptionsRead, VendorRead


class ConfigurationService:
    def __init__(
        self, repository: TransactionScope[ConfigurationRepository], vendors: VendorManager
    ) -> None:
        self._repository = repository
        self._vendors = vendors

    async def get(self) -> AppConfiguration:
        async with self._repository() as repository:
            return await repository.get()

    async def replace(self, new: ConfigurationWrite, updated_by: UserId) -> AppConfiguration:
        backtest_vendor = _require_available(new.backtest_vendor, self._vendors.backtest_options())
        paper_trading_vendor = (
            None
            if new.paper_trading_vendor is None
            else _require_available(new.paper_trading_vendor, self._vendors.paper_trading_options())
        )
        async with self._repository() as repository:
            configuration = await repository.get()
            configuration.replace(
                backtest_vendor=backtest_vendor,
                paper_trading_vendor=paper_trading_vendor,
                default_initial_cash=new.default_initial_cash,
                updated_by=updated_by,
            )
        return configuration

    def vendor_options(self) -> VendorOptionsRead:
        return VendorOptionsRead(
            backtest=[VendorRead.model_validate(v) for v in self._vendors.backtest_options()],
            paper_trading=[
                VendorRead.model_validate(v) for v in self._vendors.paper_trading_options()
            ],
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
