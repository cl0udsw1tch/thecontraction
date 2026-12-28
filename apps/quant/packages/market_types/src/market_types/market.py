"""Option market value types shared by algorithms, data sources and backtesters.

Uploaded verbatim into QuantConnect with the algorithms, so it must stay
standard-library only and run on Python 3.11.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from enum import StrEnum


class OptionRight(StrEnum):
    CALL = "call"
    PUT = "put"


@dataclass(frozen=True, slots=True)
class OptionContract:
    underlying: str
    expiry: date
    strike: float
    right: OptionRight

    @property
    def symbol(self) -> str:
        """Compact OCC symbol, e.g. ``SPY250620C00590000`` (root, yymmdd, C/P, strike x 1000)."""
        right = "C" if self.right is OptionRight.CALL else "P"
        return f"{self.underlying}{self.expiry:%y%m%d}{right}{round(self.strike * 1000):08d}"

    @classmethod
    def from_symbol(cls, symbol: str) -> OptionContract:
        """Parse an OCC symbol, compact or space-padded."""
        compact = symbol.replace(" ", "")
        root, tail = compact[:-15], compact[-15:]
        if not root or tail[6] not in "CP" or not tail[:6].isdigit() or not tail[7:].isdigit():
            raise ValueError(f"Not an OCC option symbol: {symbol!r}")
        expiry = date(2000 + int(tail[0:2]), int(tail[2:4]), int(tail[4:6]))
        right = OptionRight.CALL if tail[6] == "C" else OptionRight.PUT
        return cls(root, expiry, int(tail[7:]) / 1000, right)


@dataclass(frozen=True, slots=True)
class Greeks:
    delta: float
    gamma: float
    theta: float
    vega: float


@dataclass(frozen=True, slots=True)
class OptionQuote:
    contract: OptionContract
    bid: float
    ask: float
    implied_volatility: float | None = None
    greeks: Greeks | None = None

    @property
    def mid(self) -> float:
        return (self.bid + self.ask) / 2


@dataclass(frozen=True, slots=True)
class ContractObservation:
    """One snapshot of a single option contract, with whatever the source provides."""

    time: datetime
    bid: float
    ask: float
    underlying_price: float | None = None
    implied_volatility: float | None = None
    greeks: Greeks | None = None

    @property
    def mid(self) -> float:
        return (self.bid + self.ask) / 2


@dataclass(frozen=True, slots=True)
class OptionChain:
    """Snapshot of one underlying's listed options at a point in time."""

    underlying: str
    underlying_price: float
    quotes: tuple[OptionQuote, ...]

    def quote(self, contract: OptionContract) -> OptionQuote | None:
        return next((q for q in self.quotes if q.contract == contract), None)

    def expiries(self) -> list[date]:
        return sorted({q.contract.expiry for q in self.quotes})

    def nearest_expiry(self, today: date, target_dte: int) -> date | None:
        return min(
            self.expiries(),
            key=lambda expiry: abs((expiry - today).days - target_dte),
            default=None,
        )

    def side(self, expiry: date, right: OptionRight) -> list[OptionQuote]:
        """Quotes for one expiry and right, ordered by strike."""
        return sorted(
            (q for q in self.quotes if q.contract.expiry == expiry and q.contract.right is right),
            key=lambda q: q.contract.strike,
        )

    def closest_to_delta(
        self, expiry: date, right: OptionRight, target: float
    ) -> OptionQuote | None:
        """Quote whose absolute delta is nearest ``target`` (e.g. 0.16 for a 16-delta leg)."""
        candidates = [(q, q.greeks.delta) for q in self.side(expiry, right) if q.greeks is not None]
        best = min(candidates, key=lambda pair: abs(abs(pair[1]) - target), default=None)
        return None if best is None else best[0]

    def further_out_of_the_money(self, quote: OptionQuote, distance: float) -> OptionQuote | None:
        """Quote on the same expiry and right, strictly further out of the money than
        ``quote``, whose strike is nearest ``distance`` points beyond it (a spread's wing).

        Restricting to the out-of-the-money side matters when strikes are sparse: the
        strike nearest the target can otherwise land on the wrong side, inverting the
        spread.
        """
        strike = quote.contract.strike
        if quote.contract.right is OptionRight.CALL:
            target = strike + distance
            beyond = [
                q
                for q in self.side(quote.contract.expiry, OptionRight.CALL)
                if q.contract.strike > strike
            ]
        else:
            target = strike - distance
            beyond = [
                q
                for q in self.side(quote.contract.expiry, OptionRight.PUT)
                if q.contract.strike < strike
            ]
        return min(beyond, key=lambda q: abs(q.contract.strike - target), default=None)


@dataclass(frozen=True, slots=True)
class ChainSnapshot:
    """An option chain as of one moment, as data sources stream them."""

    time: datetime
    chain: OptionChain
