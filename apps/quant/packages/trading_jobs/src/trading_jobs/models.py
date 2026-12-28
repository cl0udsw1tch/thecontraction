import uuid
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta
from enum import StrEnum
from typing import NewType, TypedDict

from database.queue import WorkerId
from market_types.json_types import JsonObject

TradingJobId = NewType("TradingJobId", uuid.UUID)


class AccountMode(StrEnum):
    PAPER = "paper"  # Replays held data through a simulated account, as a batch.
    LIVE = "live"  # Real-time data and a real broker account, until stopped.


class TradingJobStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"  # Claimed by a trading worker, which holds a lease on it.
    COMPLETED = "completed"  # A paper replay reached the end of its window.
    STOPPED = "stopped"  # Stopped on request.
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
class TradingJob:
    """One strategy trading through a broker account: a paper replay over a window of
    held data, or live until stopped."""

    created_by_id: uuid.UUID
    strategy_key: str
    parameters: JsonObject
    account_mode: AccountMode
    data_source: str  # Where option chains come from: replayed (paper) or streamed (live).
    # A broker plugin key; None means the trading worker's default for the mode (paper:
    # the simulated account). The worker records the key it used.
    broker: str | None
    start_date: date | None  # The replay window (paper); None for live.
    end_date: date | None
    initial_cash: int
    status: TradingJobStatus = TradingJobStatus.PENDING
    progress: float = 0.0  # Through the replay window; stays 0 for live.
    stop_requested_at: datetime | None = None
    claimed_by: WorkerId | None = None
    lease_expires_at: datetime | None = None
    attempts: int = 0
    # What a live trading job's worker needs to resume it after a restart (the engine's
    # books at its last checkpoint). Not kept for paper replays, which start over.
    state: JsonObject | None = None
    error: str | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    id: TradingJobId = field(default_factory=lambda: TradingJobId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    @property
    def finished(self) -> bool:
        return self.status in (
            TradingJobStatus.COMPLETED,
            TradingJobStatus.STOPPED,
            TradingJobStatus.FAILED,
        )

    @property
    def stop_requested(self) -> bool:
        return self.stop_requested_at is not None

    def claim(self, worker: WorkerId, lease: timedelta, now: datetime) -> None:
        self.status = TradingJobStatus.RUNNING
        self.claimed_by = worker
        self.lease_expires_at = now + lease
        self.attempts += 1
        if self.started_at is None:
            self.started_at = now

    def renew(self, lease: timedelta, now: datetime) -> None:
        self.lease_expires_at = now + lease

    def release(self) -> None:
        """Back to the queue (the worker is shutting down), not counting the attempt."""
        self.status = TradingJobStatus.PENDING
        self.claimed_by = None
        self.lease_expires_at = None
        self.attempts = max(self.attempts - 1, 0)

    def record_broker(self, broker: str) -> None:
        self.broker = broker

    def save_state(self, state: JsonObject) -> None:
        self.state = state

    def report_progress(self, progress: float) -> None:
        self.progress = min(max(progress, 0.0), 1.0)

    def request_stop(self, now: datetime) -> None:
        """Stop a pending trading job at once; ask the worker running one to stop it."""
        if self.status is TradingJobStatus.PENDING:
            self.stop_requested_at = now
            self._finish(TradingJobStatus.STOPPED)
        elif self.status is TradingJobStatus.RUNNING and self.stop_requested_at is None:
            self.stop_requested_at = now

    def mark_completed(self) -> None:
        self._finish(TradingJobStatus.COMPLETED)
        self.progress = 1.0

    def mark_stopped(self, warning: str | None = None) -> None:
        """Stopped on request. ``warning`` is kept in ``error`` for something the stop
        left behind (e.g. trades that couldn't be closed)."""
        self._finish(TradingJobStatus.STOPPED)
        self.error = warning

    def mark_failed(self, error: str) -> None:
        self._finish(TradingJobStatus.FAILED)
        self.error = error

    def _finish(self, status: TradingJobStatus) -> None:
        self.status = status
        self.claimed_by = None
        self.lease_expires_at = None
        self.finished_at = datetime.now(UTC)


@dataclass(eq=False, kw_only=True)
class TradingJobResult:
    """What a trading job traded, to date. Rewritten as the trading job runs and when it
    finishes; headline statistics are columns so trading jobs can be compared in SQL."""

    trading_job_id: TradingJobId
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
    updated_at: datetime = field(default_factory=lambda: datetime.now(UTC))


@dataclass(frozen=True, slots=True)
class TradingJobDetail:
    trading_job: TradingJob
    result: TradingJobResult | None
