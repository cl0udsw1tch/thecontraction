"""Value types exchanged between services and vendor engines."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from enum import StrEnum
from typing import NewType

from bayes_broker.algorithms import AlgorithmParameters
from bayes_broker.algorithms.market import OptionChain, OptionContract

EngineHandle = NewType("EngineHandle", str)
"""Opaque identifier for a submitted run. Only the engine that issued it interprets it."""


class EngineStatus(StrEnum):
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class DeploymentStatus(StrEnum):
    RUNNING = "running"
    STOPPED = "stopped"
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
    status: EngineStatus
    progress: float  # 0.0 to 1.0
    error: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class Statistics:
    """Headline metrics every engine must report, plus whatever else it offers."""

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


@dataclass(frozen=True, slots=True, kw_only=True)
class PaperTradingSpec:
    name: str
    algorithm_key: str
    parameters: AlgorithmParameters
    initial_cash: int


@dataclass(frozen=True, slots=True)
class DeploymentProgress:
    status: DeploymentStatus
    error: str | None = None


@dataclass(frozen=True, slots=True)
class ChainSnapshot:
    time: datetime
    chain: OptionChain


@dataclass(frozen=True, slots=True)
class SessionWindow:
    """A slice of the trading day, in exchange-local (New York) time."""

    start: time
    end: time


@dataclass(frozen=True, slots=True, kw_only=True)
class Coverage:
    """The slice of the options market a data source can serve."""

    underlyings: frozenset[str] | None  # None: any listed underlying
    start: date | None
    end: date | None
    interval: timedelta  # Finest spacing between snapshots.
    quotes: bool  # Bid/ask quotes, as opposed to bars built from trades.
    greeks: bool
    windows: tuple[SessionWindow, ...] = ()  # Empty: the full session.


@dataclass(frozen=True, slots=True, kw_only=True)
class ChainRequest:
    """What an engine asks a data source for. Sources should send no more than
    this, though the engine filters to the algorithm's universe regardless."""

    underlying: str
    start: date
    end: date
    interval: timedelta
    min_dte: int
    max_dte: int
    strikes_each_side: int


@dataclass(frozen=True, slots=True)
class PriceBar:
    time: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float | None = None


@dataclass(frozen=True, slots=True)
class ContractListing:
    """A contract quoted on a given date, for choosing one to analyse or trade."""

    contract: OptionContract
    bid: float
    ask: float
    implied_volatility: float | None = None
    delta: float | None = None
