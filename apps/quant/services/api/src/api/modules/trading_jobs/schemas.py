from datetime import date, datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, JsonValue, PositiveInt, model_validator

from api.modules.users.models import UserId
from trading_jobs.models import (
    AccountMode,
    EquityPointJson,
    FillJson,
    TradingJobId,
    TradingJobStatus,
)


class TradingJobCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    strategy: str
    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    account_mode: AccountMode = AccountMode.PAPER
    # Paper: a historical data source with option chains, replayed over the window. Live: a
    # live data source, streamed.
    data_source: str = Field(min_length=1)
    # A broker plugin key. Paper: None means the worker's default, the simulated account.
    # Live: required (no account is assumed for real money).
    broker: str | None = Field(default=None, min_length=1)
    start_date: date | None = None  # The replay window; required for paper, not for live.
    end_date: date | None = None
    initial_cash: PositiveInt | None = None  # Falls back to the configured default.

    @model_validator(mode="after")
    def _window_matches_mode(self) -> Self:
        window = (self.start_date, self.end_date)
        if self.account_mode is AccountMode.PAPER:
            if self.start_date is None or self.end_date is None:
                raise ValueError(
                    "A paper trading job replays a window: set start_date and end_date"
                )
            if self.end_date <= self.start_date:
                raise ValueError("end_date must be after start_date")
        elif window != (None, None):
            raise ValueError("A live trading job trades until stopped: leave out the dates")
        return self


class TradingJobRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: TradingJobId
    created_by_id: UserId
    strategy_key: str
    parameters: dict[str, JsonValue]
    account_mode: AccountMode
    data_source: str
    broker: str | None  # Set once the trading worker starts it, if it wasn't requested.
    start_date: date | None
    end_date: date | None
    status: TradingJobStatus
    progress: float
    initial_cash: int
    stop_requested_at: datetime | None
    attempts: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


class TradingJobResultRead(BaseModel):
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
    updated_at: datetime


class TradingJobDetailRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    trading_job: TradingJobRead
    result: TradingJobResultRead | None
