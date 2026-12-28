"""Value types data sources serve."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from enum import StrEnum

from errors import CoverageError
from market_types.market import OptionContract


class DataKind(StrEnum):
    CHAINS = "chains"  # Option chain snapshots, replayed by the simulator backtester.
    HISTORY = "history"  # Historical series for charts and analysis.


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

    def require(self, underlying: str, start: date, end: date, source: str) -> None:
        """Raise ``CoverageError`` unless this covers ``underlying`` from ``start`` to
        ``end``; ``source`` names the data source in the message."""
        if self.underlyings is not None and underlying not in self.underlyings:
            covered = ", ".join(sorted(self.underlyings))
            raise CoverageError(f"{source} doesn't cover {underlying} (covers {covered})")
        if self.start is not None and start < self.start:
            raise CoverageError(f"{source} data starts {self.start:%Y-%m-%d}")
        if self.end is not None and end > self.end:
            raise CoverageError(f"{source} data ends {self.end:%Y-%m-%d}")


@dataclass(frozen=True, slots=True, kw_only=True)
class ChainRequest:
    """What the simulator asks a data source for. Sources should send no more than
    this, though the trading engine filters to the strategy's universe regardless."""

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
