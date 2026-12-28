from datetime import date, datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, JsonValue, PositiveInt, model_validator

from bayes_broker.users.models import UserId

from .models import BacktestRunId, BacktestStatus, EquityPointJson, FillJson


class BacktestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    algorithm: str
    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    start_date: date
    end_date: date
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
    algorithm_key: str
    parameters: dict[str, JsonValue]
    vendor: str
    status: BacktestStatus
    progress: float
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
