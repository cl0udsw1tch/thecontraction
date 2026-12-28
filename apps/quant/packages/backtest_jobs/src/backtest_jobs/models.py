import uuid
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta
from enum import StrEnum
from typing import NewType, TypedDict

from database.queue import WorkerId
from market_types.json_types import JsonObject

BacktestRunId = NewType("BacktestRunId", uuid.UUID)


class BacktestStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"  # Claimed by a worker, which holds a lease on it.
    COMPLETED = "completed"
    FAILED = "failed"


class EquityPointJson(TypedDict):
    time: str
    equity: float


class FillJson(TypedDict):
    time: str
    symbol: str
    quantity: float
    price: float


@dataclass(eq=False, kw_only=True)
class BacktestRun:
    created_by_id: uuid.UUID
    strategy_key: str
    parameters: JsonObject
    # A backtester plugin key or a data source the simulator replays; None means the
    # default of the worker that claims it, which records the key it used.
    backtester: str | None
    start_date: date
    end_date: date
    initial_cash: int
    status: BacktestStatus = BacktestStatus.QUEUED
    progress: float = 0.0
    # The backtester's identifier for the submitted run. A worker that reclaims a run
    # resumes from it if the backtester keeps runs outside the worker (QuantConnect).
    backtester_handle: str | None = None
    claimed_by: WorkerId | None = None
    lease_expires_at: datetime | None = None
    attempts: int = 0
    error: str | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    id: BacktestRunId = field(default_factory=lambda: BacktestRunId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    @property
    def finished(self) -> bool:
        return self.status in (BacktestStatus.COMPLETED, BacktestStatus.FAILED)

    def claim(self, worker: WorkerId, lease: timedelta, now: datetime) -> None:
        """Take the run for ``worker`` until ``now + lease``; it must renew before then."""
        self.status = BacktestStatus.RUNNING
        self.claimed_by = worker
        self.lease_expires_at = now + lease
        self.attempts += 1
        if self.started_at is None:
            self.started_at = now

    def renew(self, lease: timedelta, now: datetime) -> None:
        self.lease_expires_at = now + lease

    def release(self) -> None:
        """Hand the run back to the queue (a worker shutting down). It keeps its handle,
        so a backtester whose runs outlive the worker is resumed rather than rerun, and
        the claim doesn't count as an attempt."""
        self.status = BacktestStatus.QUEUED
        self.claimed_by = None
        self.lease_expires_at = None
        self.attempts = max(self.attempts - 1, 0)

    def record_submission(self, backtester: str, handle: str) -> None:
        self.backtester = backtester
        self.backtester_handle = handle

    def report_progress(self, progress: float) -> None:
        self.progress = min(max(progress, 0.0), 1.0)

    def mark_completed(self) -> None:
        self._finish(BacktestStatus.COMPLETED)
        self.progress = 1.0

    def mark_failed(self, error: str) -> None:
        self._finish(BacktestStatus.FAILED)
        self.error = error

    def _finish(self, status: BacktestStatus) -> None:
        self.status = status
        self.claimed_by = None
        self.lease_expires_at = None
        self.finished_at = datetime.now(UTC)


@dataclass(eq=False, kw_only=True)
class BacktestRunResult:
    """Backtester output for a completed run. Headline statistics are separate fields so
    database plugins can store them as sortable columns."""

    run_id: BacktestRunId
    total_return: float | None
    cagr: float | None
    sharpe_ratio: float | None
    sortino_ratio: float | None
    max_drawdown: float | None
    win_rate: float | None
    total_orders: int | None
    extra_statistics: dict[str, str]
    equity_curve: list[EquityPointJson]
    fills: list[FillJson]


@dataclass(frozen=True, slots=True)
class BacktestRunDetail:
    run: BacktestRun
    result: BacktestRunResult | None
