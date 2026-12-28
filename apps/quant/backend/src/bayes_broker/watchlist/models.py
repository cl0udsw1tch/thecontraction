from dataclasses import dataclass, field
from datetime import UTC, datetime

from bayes_broker.users.models import UserId


@dataclass(eq=False, kw_only=True)
class TrackedTicker:
    """A ticker the team is following; the history page charts each one."""

    symbol: str  # Upper-case, e.g. "SPY".
    added_by_id: UserId | None = None
    added_at: datetime = field(default_factory=lambda: datetime.now(UTC))
