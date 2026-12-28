from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Final

from api.modules.users.models import UserId
from core.plugins import VendorKey

SINGLETON_ID: Final = 1


@dataclass(eq=False, kw_only=True)
class AppConfiguration:
    """The app's one shared configuration, editable by any user. The backtester is the
    backtests service's (``DEFAULT_BACKTESTER``) unless a run names one."""

    paper_trading_vendor: VendorKey | None
    default_initial_cash: int
    updated_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    updated_by_id: UserId | None = None
    id: int = SINGLETON_ID

    def replace(
        self,
        *,
        paper_trading_vendor: VendorKey | None,
        default_initial_cash: int,
        updated_by: UserId,
    ) -> None:
        self.paper_trading_vendor = paper_trading_vendor
        self.default_initial_cash = default_initial_cash
        self.updated_by_id = updated_by
        self.updated_at = datetime.now(UTC)
