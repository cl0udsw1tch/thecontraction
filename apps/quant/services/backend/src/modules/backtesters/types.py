"""Value types exchanged between the backtesting feature and backtesters."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date, datetime
from enum import StrEnum
from typing import NewType

from modules.algorithms import AlgorithmParameters

RunHandle = NewType("RunHandle", str)
"""Opaque identifier for a submitted run. Only the backtester that issued it interprets it."""


class RunStatus(StrEnum):
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass(frozen=True, slots=True, kw_only=True)
class BacktestSpec:
    name: str
    algorithm_key: str
    parameters: AlgorithmParameters
    start: date
    end: date
    initial_cash: int


@dataclass(frozen=True, slots=True)
class BacktestProgress:
    status: RunStatus
    progress: float  # 0.0 to 1.0
    error: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Statistics:
    """Headline metrics every backtester must report, plus whatever else it offers."""

    total_return: float | None
    cagr: float | None
    sharpe_ratio: float | None
    sortino_ratio: float | None
    max_drawdown: float | None
    win_rate: float | None
    total_orders: int | None
    extra: Mapping[str, str] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class EquityPoint:
    time: datetime
    equity: float


@dataclass(frozen=True, slots=True)
class Fill:
    time: datetime
    symbol: str
    quantity: float
    price: float


@dataclass(frozen=True, slots=True)
class BacktestResult:
    statistics: Statistics
    equity_curve: tuple[EquityPoint, ...]
    fills: tuple[Fill, ...]
