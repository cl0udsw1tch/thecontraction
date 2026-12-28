"""The historical data contract: held option chains and series.

A historical source plugin is a subpackage of ``historical_data`` exposing
``PLUGIN: HistoricalSourcePlugin``. It serves chains (replayed by the simulator backtester
and by paper trading jobs), history (charts and analysis), or both. What it will serve
but doesn't yet is listed in ``planned``, so the UI can show it as coming. Real-time
data is a separate component, ``live_data``.
"""

from collections.abc import AsyncIterator, Callable, Sequence
from contextlib import AsyncExitStack
from dataclasses import dataclass, field
from datetime import date
from typing import Protocol

from market_types.market import ChainSnapshot, ContractObservation, OptionContract
from object_store.interface import ObjectStore
from plugin_framework import Plugin

from .types import ChainRequest, ContractListing, Coverage, DataKind, PriceBar

type ChainFeed = Callable[[ChainRequest], AsyncIterator[ChainSnapshot]]
"""Streams chain snapshots in time order. Any async generator function fits, so a
data source can be a plain function rather than a class."""


@dataclass(frozen=True, slots=True)
class ChainSource:
    """Historical option chains: what they cover, and how to stream them."""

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


@dataclass(frozen=True, slots=True)
class HistoricalSourceContext:
    """What data source factories receive from the app."""

    store: ObjectStore  # Where downloaded or mirrored market data lives.
    resources: AsyncExitStack  # Register clients here so they close on shutdown.


type ChainSourceFactory = Callable[[HistoricalSourceContext], ChainSource]
type HistoryFactory = Callable[[HistoricalSourceContext], HistorySource]


@dataclass(frozen=True, slots=True, kw_only=True)
class HistoricalSourcePlugin(Plugin):
    chains: ChainSourceFactory | None = None
    history: HistoryFactory | None = None
    planned: frozenset[DataKind] = field(default_factory=frozenset)

    def provides(self, kind: DataKind) -> bool:
        match kind:
            case DataKind.CHAINS:
                return self.chains is not None
            case DataKind.HISTORY:
                return self.history is not None
