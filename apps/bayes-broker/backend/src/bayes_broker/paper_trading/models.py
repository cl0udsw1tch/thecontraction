import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from enum import StrEnum
from typing import NewType

from bayes_broker.json_types import JsonObject
from bayes_broker.users.models import UserId
from bayes_broker.vendors.interface import VendorKey
from bayes_broker.vendors.types import EngineHandle

PaperTradingSessionId = NewType("PaperTradingSessionId", uuid.UUID)


class PaperTradingStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    STOPPING = "stopping"
    STOPPED = "stopped"
    FAILED = "failed"


@dataclass(eq=False, kw_only=True)
class PaperTradingSession:
    """One algorithm deployed against a broker's paper (simulated) account."""

    created_by_id: UserId
    algorithm_key: str
    parameters: JsonObject
    # Snapshotted at creation for the same reason as BacktestRun.vendor.
    vendor: VendorKey
    initial_cash: int
    status: PaperTradingStatus = PaperTradingStatus.PENDING
    engine_handle: str | None = None
    error: str | None = None
    started_at: datetime | None = None
    stopped_at: datetime | None = None
    id: PaperTradingSessionId = field(default_factory=lambda: PaperTradingSessionId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def mark_running(self, handle: EngineHandle) -> None:
        self.engine_handle = handle
        self.status = PaperTradingStatus.RUNNING
        self.started_at = datetime.now(UTC)

    def begin_stopping(self) -> EngineHandle | None:
        """Claim the stop. Returns the handle to stop, or ``None`` if not running."""
        if self.status is not PaperTradingStatus.RUNNING or self.engine_handle is None:
            return None
        self.status = PaperTradingStatus.STOPPING
        return EngineHandle(self.engine_handle)

    def abort_stopping(self, error: str) -> None:
        self.status = PaperTradingStatus.RUNNING
        self.error = error

    def mark_stopped(self) -> None:
        self.status = PaperTradingStatus.STOPPED
        self.stopped_at = datetime.now(UTC)

    def mark_failed(self, error: str) -> None:
        self.status = PaperTradingStatus.FAILED
        self.error = error
        self.stopped_at = datetime.now(UTC)
