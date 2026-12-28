"""Typed QuantConnect API v2 responses.

Shapes follow QuantConnect's API reference but haven't been exercised against the
live API yet (it needs the Researcher tier). Unknown fields are ignored so
additive API changes don't break parsing.
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class _Model(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")


class Envelope(_Model):
    success: bool
    errors: list[str] = Field(default_factory=list)


class Project(_Model):
    project_id: int
    name: str


class ProjectsResponse(Envelope):
    projects: list[Project] = Field(default_factory=list)


class ProjectFile(_Model):
    name: str


class FilesResponse(Envelope):
    files: list[ProjectFile] = Field(default_factory=list)


type CompileState = Literal["InQueue", "BuildSuccess", "BuildError"]


class CompileResponse(Envelope):
    compile_id: str
    state: CompileState
    logs: list[str] = Field(default_factory=list)


class Backtest(_Model):
    backtest_id: str
    completed: bool = False
    progress: float = 0.0
    error: str | None = None
    stacktrace: str | None = None
    statistics: dict[str, str] = Field(default_factory=dict)


class BacktestResponse(Envelope):
    backtest: Backtest


class ChartSeries(_Model):
    # Candlestick points: [unix time, open, high, low, close].
    values: list[tuple[int, float, float, float, float]] = Field(default_factory=list)


class Chart(_Model):
    name: str
    series: dict[str, ChartSeries] = Field(default_factory=dict)


class ChartResponse(Envelope):
    chart: Chart


class OrderSymbol(_Model):
    value: str


class Order(_Model):
    id: int
    symbol: OrderSymbol
    quantity: float
    price: float
    time: datetime
    status: int


class OrdersResponse(Envelope):
    orders: list[Order] = Field(default_factory=list)
    length: int = 0
