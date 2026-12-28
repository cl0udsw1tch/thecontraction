"""What a trading engine reports: fills, a daily equity curve and headline statistics."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime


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
class TradingResult:
    statistics: Statistics
    equity_curve: tuple[EquityPoint, ...]
    fills: tuple[Fill, ...]
