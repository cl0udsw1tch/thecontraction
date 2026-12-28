"""The vendor contract: what the app needs from vendors, and how a vendor plugin
declares what it offers.

A vendor plugin is a subpackage of ``vendors`` exposing ``PLUGIN: VendorPlugin``.
It provides one or more capabilities through factories; the manager builds them
on demand. Capabilities a vendor will offer but doesn't yet are listed in
``planned`` so the UI can show them as coming.
"""

from collections.abc import AsyncIterator, Callable, Sequence
from contextlib import AsyncExitStack
from dataclasses import dataclass, field
from datetime import date
from enum import StrEnum
from typing import NewType, Protocol

from bayes_broker.algorithms.market import ContractObservation, OptionContract
from bayes_broker.plugins import Plugin
from bayes_broker.storage.interface import ObjectStore

from .types import (
    BacktestProgress,
    BacktestResult,
    BacktestSpec,
    ChainRequest,
    ChainSnapshot,
    ContractListing,
    Coverage,
    DeploymentProgress,
    EngineHandle,
    PaperTradingSpec,
    PriceBar,
)

VendorKey = NewType("VendorKey", str)
"""A vendor plugin's key, e.g. ``quantconnect``. Stored with runs and configuration."""


class BacktestEngine(Protocol):
    """Runs an algorithm over historical data."""

    def validate(self, spec: BacktestSpec) -> None:
        """Raise ``CoverageError`` if this engine can't run ``spec``."""
        ...

    async def submit(self, spec: BacktestSpec) -> EngineHandle: ...

    async def progress(self, handle: EngineHandle) -> BacktestProgress: ...

    async def result(self, handle: EngineHandle) -> BacktestResult: ...


class PaperTradingEngine(Protocol):
    """Runs an algorithm live against simulated (paper) fills."""

    async def deploy(self, spec: PaperTradingSpec) -> EngineHandle: ...

    async def status(self, handle: EngineHandle) -> DeploymentProgress: ...

    async def stop(self, handle: EngineHandle) -> None: ...


type ChainFeed = Callable[[ChainRequest], AsyncIterator[ChainSnapshot]]
"""Streams chain snapshots in time order. Any async generator function fits, so a
data vendor can be a plain function rather than a class."""


@dataclass(frozen=True, slots=True)
class MarketData:
    """A historical options data source: what it covers, and how to stream it."""

    name: str
    coverage: Coverage
    feed: ChainFeed


class HistorySource(Protocol):
    """Historical series for charts and analysis: the underlying, the contracts listed
    on a date, and one contract's history. Fields a source lacks are ``None``."""

    @property
    def coverage(self) -> Coverage: ...

    async def underlying_bars(self, ticker: str, start: date, end: date) -> Sequence[PriceBar]: ...

    async def option_contracts(self, ticker: str, as_of: date) -> Sequence[ContractListing]: ...

    async def contract_history(
        self, contract: OptionContract, start: date, end: date
    ) -> Sequence[ContractObservation]: ...


class Capability(StrEnum):
    BACKTESTING = "backtesting"  # Runs backtests itself (e.g. in its own cloud).
    MARKET_DATA = "market_data"  # Supplies data; backtests run on the local engine.
    HISTORY = "history"  # Serves historical series for charts and analysis.
    PAPER_TRADING = "paper_trading"


@dataclass(frozen=True, slots=True)
class VendorContext:
    """What vendor factories receive from the app."""

    store: ObjectStore  # Where downloaded or mirrored market data lives.
    resources: AsyncExitStack  # Register clients here so they close on shutdown.


type BacktestEngineFactory = Callable[[VendorContext], BacktestEngine]
type MarketDataFactory = Callable[[VendorContext], MarketData]
type PaperTradingEngineFactory = Callable[[VendorContext], PaperTradingEngine]
type HistoryFactory = Callable[[VendorContext], HistorySource]


@dataclass(frozen=True, slots=True, kw_only=True)
class VendorPlugin(Plugin):
    backtest_engine: BacktestEngineFactory | None = None
    market_data: MarketDataFactory | None = None
    paper_trading_engine: PaperTradingEngineFactory | None = None
    history: HistoryFactory | None = None
    planned: frozenset[Capability] = field(default_factory=frozenset)

    def provides(self, capability: Capability) -> bool:
        match capability:
            case Capability.BACKTESTING:
                return self.backtest_engine is not None
            case Capability.MARKET_DATA:
                return self.market_data is not None
            case Capability.HISTORY:
                return self.history is not None
            case Capability.PAPER_TRADING:
                return self.paper_trading_engine is not None
