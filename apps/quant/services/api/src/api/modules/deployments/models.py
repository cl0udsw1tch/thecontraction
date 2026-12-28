import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from enum import StrEnum
from typing import NewType

from api.modules.brokers.types import DeploymentHandle
from api.modules.users.models import UserId
from core.json_types import JsonObject
from core.plugins import VendorKey

DeploymentId = NewType("DeploymentId", uuid.UUID)


class DeploymentStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    STOPPING = "stopping"
    STOPPED = "stopped"
    FAILED = "failed"


@dataclass(eq=False, kw_only=True)
class Deployment:
    """One strategy deployed against a broker's paper (simulated) account."""

    created_by_id: UserId
    strategy_key: str
    parameters: JsonObject
    # Snapshotted at creation for the same reason as BacktestRun.vendor.
    vendor: VendorKey
    initial_cash: int
    status: DeploymentStatus = DeploymentStatus.PENDING
    engine_handle: str | None = None
    error: str | None = None
    started_at: datetime | None = None
    stopped_at: datetime | None = None
    id: DeploymentId = field(default_factory=lambda: DeploymentId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def mark_running(self, handle: DeploymentHandle) -> None:
        self.engine_handle = handle
        self.status = DeploymentStatus.RUNNING
        self.started_at = datetime.now(UTC)

    def begin_stopping(self) -> DeploymentHandle | None:
        """Claim the stop. Returns the handle to stop, or ``None`` if not running."""
        if self.status is not DeploymentStatus.RUNNING or self.engine_handle is None:
            return None
        self.status = DeploymentStatus.STOPPING
        return DeploymentHandle(self.engine_handle)

    def abort_stopping(self, error: str) -> None:
        self.status = DeploymentStatus.RUNNING
        self.error = error

    def mark_stopped(self) -> None:
        self.status = DeploymentStatus.STOPPED
        self.stopped_at = datetime.now(UTC)

    def mark_failed(self, error: str) -> None:
        self.status = DeploymentStatus.FAILED
        self.error = error
        self.stopped_at = datetime.now(UTC)
