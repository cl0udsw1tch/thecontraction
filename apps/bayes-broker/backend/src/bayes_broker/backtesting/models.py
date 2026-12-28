import uuid
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from enum import StrEnum
from typing import NewType, Self, TypedDict

from bayes_broker.json_types import JsonObject
from bayes_broker.users.models import UserId
from bayes_broker.vendors.interface import VendorKey
from bayes_broker.vendors.types import BacktestResult, EngineHandle

BacktestRunId = NewType("BacktestRunId", uuid.UUID)


class BacktestStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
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
    created_by_id: UserId
    algorithm_key: str
    parameters: JsonObject
    # Snapshotted from the configuration at submission: the run must keep talking
    # to the engine that holds its handle even if the configured vendor changes.
    vendor: VendorKey
    start_date: date
    end_date: date
    initial_cash: int
    status: BacktestStatus = BacktestStatus.QUEUED
    progress: float = 0.0
    engine_handle: str | None = None
    error: str | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    id: BacktestRunId = field(default_factory=lambda: BacktestRunId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def mark_running(self, handle: EngineHandle) -> None:
        self.engine_handle = handle
        self.status = BacktestStatus.RUNNING
        self.started_at = datetime.now(UTC)

    def report_progress(self, progress: float) -> None:
        self.progress = min(max(progress, 0.0), 1.0)

    def mark_completed(self) -> None:
        self.status = BacktestStatus.COMPLETED
        self.progress = 1.0
        self.finished_at = datetime.now(UTC)

    def mark_failed(self, error: str) -> None:
        self.status = BacktestStatus.FAILED
        self.error = error
        self.finished_at = datetime.now(UTC)


@dataclass(eq=False, kw_only=True)
class BacktestRunResult:
    """Engine output for a completed run. Headline statistics are separate fields so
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

    @classmethod
    def from_result(cls, run_id: BacktestRunId, result: BacktestResult) -> Self:
        stats = result.statistics
        return cls(
            run_id=run_id,
            total_return=stats.total_return,
            cagr=stats.cagr,
            sharpe_ratio=stats.sharpe_ratio,
            sortino_ratio=stats.sortino_ratio,
            max_drawdown=stats.max_drawdown,
            win_rate=stats.win_rate,
            total_orders=stats.total_orders,
            extra_statistics=dict(stats.extra),
            equity_curve=[
                EquityPointJson(time=point.time.isoformat(), equity=point.equity)
                for point in result.equity_curve
            ],
            fills=[
                FillJson(
                    time=fill.time.isoformat(),
                    symbol=fill.symbol,
                    quantity=fill.quantity,
                    price=fill.price,
                )
                for fill in result.fills
            ],
        )


@dataclass(frozen=True, slots=True)
class BacktestRunDetail:
    run: BacktestRun
    result: BacktestRunResult | None
