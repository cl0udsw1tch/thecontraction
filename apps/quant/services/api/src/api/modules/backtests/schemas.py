from datetime import date, datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, JsonValue, PositiveInt, model_validator

from api.modules.users.models import UserId
from backtest_jobs.models import BacktestRunId, BacktestStatus, EquityPointJson, FillJson


class BacktestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    strategy: str
    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    start_date: date
    end_date: date
    # A backtester plugin key (quantconnect) or a data source with option chains, which
    # the simulator replays. None: the default of the worker that executes the run.
    backtester: str | None = Field(default=None, min_length=1)
    initial_cash: PositiveInt | None = None  # Falls back to the configured default.

    @model_validator(mode="after")
    def _end_after_start(self) -> Self:
        if self.end_date <= self.start_date:
            raise ValueError("end_date must be after start_date")
        return self


class BacktestRunRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: BacktestRunId
    created_by_id: UserId
    strategy_key: str
    parameters: dict[str, JsonValue]
    backtester: str | None  # Set once a worker submits the run, if it wasn't requested.
    status: BacktestStatus
    progress: float
    attempts: int  # Workers that have claimed the run.
    start_date: date
    end_date: date
    initial_cash: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


class BacktestResultRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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


class BacktestRunDetailRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    run: BacktestRunRead
    result: BacktestResultRead | None
