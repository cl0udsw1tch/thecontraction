"""The algorithm interface every strategy implements, and the context engines provide.

Algorithms depend only on ``StrategyContext``, never on a vendor SDK, so the same
class runs inside QuantConnect's LEAN, the local engine, or a paper trading runtime.
Portable: stdlib only, Python 3.11 (no PEP 695 syntax).
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import ClassVar, Generic, Protocol, TypeVar, final

from market_types.market import OptionChain
from market_types.orders import ComboOrder, Trade


@dataclass(frozen=True, kw_only=True)
class StrategyParameters:
    """Tunable inputs shared by every algorithm. Subclasses add their own fields."""

    underlying: str = "SPY"
    max_open_trades: int = 1


ParametersT = TypeVar("ParametersT", bound=StrategyParameters)


@dataclass(frozen=True, slots=True)
class Universe:
    """The slice of the option market an algorithm needs the engine to subscribe to."""

    underlying: str
    min_dte: int
    max_dte: int
    strikes_each_side: int


class StrategyContext(Protocol):
    """What an algorithm may observe and do. Each execution engine implements this."""

    @property
    def now(self) -> datetime: ...

    def option_chain(self, underlying: str) -> OptionChain | None: ...

    def open_trades(self) -> Sequence[Trade]: ...

    def open(self, order: ComboOrder) -> None: ...

    def close(self, trade: Trade) -> None: ...

    def log(self, message: str) -> None: ...


class Strategy(ABC, Generic[ParametersT]):
    """Base class for every trading algorithm.

    ``on_data`` is a template method that fixes the decision order for all
    algorithms: manage open trades first, then consider new entries. Subclasses
    only fill in the steps.
    """

    key: ClassVar[str]
    name: ClassVar[str]
    description: ClassVar[str]
    parameters_type: ClassVar[type[StrategyParameters]]
    # Bump when behaviour changes, so configurations fingerprinted under the old
    # behaviour stay distinct (see fingerprint.py).
    version: ClassVar[str] = "1"

    def __init__(self, parameters: ParametersT) -> None:
        self.parameters = parameters

    @abstractmethod
    def universe(self) -> Universe:
        """Contracts the engine must stream for this algorithm."""

    def on_start(self, context: StrategyContext) -> None:
        """Called once before the first data point."""

    @final
    def on_data(self, context: StrategyContext) -> None:
        chain = context.option_chain(self.parameters.underlying)
        if chain is None:
            return
        self.observe(context, chain)
        today = context.now.date()
        for trade in context.open_trades():
            # Positions are never held through expiry, so nothing is ever exercised
            # or assigned: whatever the strategy's own rules say, a trade is closed
            # at market on (or, after a data gap, after) its nearest expiry date.
            if trade.order.nearest_expiry <= today or self.should_exit(context, chain, trade):
                context.close(trade)
        if len(context.open_trades()) >= self.parameters.max_open_trades:
            return
        if self.should_enter(context, chain) and (order := self.build_entry(context, chain)):
            context.open(order)

    def observe(self, context: StrategyContext, chain: OptionChain) -> None:
        """Record this step's data before any decision. For stateful algorithms."""

    def should_enter(self, context: StrategyContext, chain: OptionChain) -> bool:
        """Entry filter (e.g. an IV-rank gate). Defaults to always eligible."""
        return True

    @abstractmethod
    def build_entry(self, context: StrategyContext, chain: OptionChain) -> ComboOrder | None:
        """The order to open now, or ``None`` when the chain offers no suitable trade."""

    @abstractmethod
    def should_exit(self, context: StrategyContext, chain: OptionChain, trade: Trade) -> bool:
        """Whether an open trade should be closed at this data point."""
