from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Final

from api.modules.users.models import UserId

SINGLETON_ID: Final = 1


@dataclass(eq=False, kw_only=True)
class AppConfiguration:
    """The app's one shared configuration, editable by any user. Which backtester and
    broker run work is the workers' configuration (``DEFAULT_BACKTESTER``,
    ``DEFAULT_BROKER``), unless a run or trading job names one."""

    default_initial_cash: int
    updated_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    updated_by_id: UserId | None = None
    id: int = SINGLETON_ID

    def replace(self, *, default_initial_cash: int, updated_by: UserId) -> None:
        self.default_initial_cash = default_initial_cash
        self.updated_by_id = updated_by
        self.updated_at = datetime.now(UTC)
