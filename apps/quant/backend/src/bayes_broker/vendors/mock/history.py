"""A deterministic synthetic options market for any ticker.

The underlying follows a geometric Brownian motion whose volatility is a
mean-reverting implied-volatility process, negatively correlated with price moves
(the leverage effect). Contracts are priced with Black-Scholes-Merton plus a linear
volatility skew, and quoted with a bid/ask spread. The same ticker always produces
the same market.
"""

import math
import zlib
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from functools import cache
from typing import Final, override
from zoneinfo import ZoneInfo

import numpy as np

from bayes_broker.algorithms.market import ContractObservation, OptionContract, OptionRight
from bayes_broker.pricing.black_scholes.model import BlackScholesMerton
from bayes_broker.pricing.interface import PricingInputs
from bayes_broker.vendors.interface import HistorySource
from bayes_broker.vendors.types import ContractListing, Coverage, PriceBar

COVERAGE: Final = Coverage(
    underlyings=None,
    start=date(2015, 1, 2),
    end=date(2025, 12, 31),
    interval=timedelta(days=1),
    quotes=True,
    greeks=True,
)

_TRADING_DAYS: Final = 252
_DRIFT: Final = 0.07
_IV_LONG_RUN: Final = 0.18
_IV_REVERSION: Final = 3.0
_IV_VOL_OF_VOL: Final = 0.6
_PRICE_IV_CORRELATION: Final = -0.6
_SKEW: Final = -0.10  # IV change per unit of log-moneyness.
_RATE: Final = 0.04
_NEW_YORK: Final = ZoneInfo("America/New_York")
_PRICER: Final = BlackScholesMerton()


@dataclass(frozen=True, slots=True)
class _Day:
    day: date
    open: float
    close: float
    implied_volatility: float


class MockHistory(HistorySource):
    @property
    @override
    def coverage(self) -> Coverage:
        return COVERAGE

    @override
    async def underlying_bars(self, ticker: str, start: date, end: date) -> Sequence[PriceBar]:
        bars = []
        for d in _path(ticker.upper()):
            if start <= d.day <= end:
                swing = abs(d.close - d.open) * 0.5 + d.close * 0.002
                high, low = max(d.open, d.close) + swing, min(d.open, d.close) - swing
                bars.append(PriceBar(_at_close(d.day), d.open, high, low, d.close))
        return bars

    @override
    async def option_contracts(self, ticker: str, as_of: date) -> Sequence[ContractListing]:
        day = _latest(ticker.upper(), as_of)
        if day is None:
            return []
        listings = []
        center = round(day.close / 5) * 5
        for expiry in _monthly_expiries(day.day, count=4):
            for strike in range(round(center * 0.8 / 5) * 5, round(center * 1.2 / 5) * 5 + 5, 5):
                for right in OptionRight:
                    contract = OptionContract(ticker.upper(), expiry, float(strike), right)
                    quote = _quote(contract, day)
                    listings.append(
                        ContractListing(
                            contract,
                            bid=quote.bid,
                            ask=quote.ask,
                            implied_volatility=quote.implied_volatility,
                            delta=quote.greeks.delta if quote.greeks else None,
                        )
                    )
        return listings

    @override
    async def contract_history(
        self, contract: OptionContract, start: date, end: date
    ) -> Sequence[ContractObservation]:
        last = min(end, contract.expiry)
        return [_quote(contract, d) for d in _path(contract.underlying) if start <= d.day <= last]


def _quote(contract: OptionContract, day: _Day) -> ContractObservation:
    years = max((contract.expiry - day.day).days, 0) / 365
    volatility = max(day.implied_volatility + _SKEW * math.log(contract.strike / day.close), 0.05)
    inputs = PricingInputs(
        underlying_price=day.close,
        strike=contract.strike,
        years_to_expiry=years,
        volatility=volatility,
        right=contract.right,
        rate=_RATE,
    )
    price = _PRICER.price(inputs)
    half_spread = max(0.01, 0.005 * price + 0.01)
    return ContractObservation(
        time=_at_close(day.day),
        bid=round(max(price - half_spread, 0.0), 2),
        ask=round(price + half_spread, 2),
        underlying_price=day.close,
        implied_volatility=volatility,
        greeks=_PRICER.greeks(inputs),
    )


@cache
def _path(ticker: str) -> tuple[_Day, ...]:
    """Daily (business-day) underlying closes and implied volatility, seeded by ticker."""
    rng = np.random.default_rng(zlib.crc32(ticker.encode()))
    dt = 1 / _TRADING_DAYS
    price = 50.0 + float(zlib.crc32(ticker.encode()) % 450)
    iv = _IV_LONG_RUN
    days: list[_Day] = []
    day = COVERAGE.start or date(2015, 1, 2)
    end = COVERAGE.end or date(2025, 12, 31)
    while day <= end:
        if day.weekday() < 5:
            shock_price, independent = rng.standard_normal(2)
            shock_iv = (
                _PRICE_IV_CORRELATION * shock_price
                + math.sqrt(1 - _PRICE_IV_CORRELATION**2) * independent
            )
            opened = price
            price *= math.exp((_DRIFT - iv**2 / 2) * dt + iv * math.sqrt(dt) * shock_price)
            iv += (
                _IV_REVERSION * (_IV_LONG_RUN - iv) * dt
                + _IV_VOL_OF_VOL * iv * math.sqrt(dt) * shock_iv
            )
            iv = min(max(iv, 0.06), 1.5)
            days.append(_Day(day, opened, price, iv))
        day += timedelta(days=1)
    return tuple(days)


def _latest(ticker: str, as_of: date) -> _Day | None:
    return next((d for d in reversed(_path(ticker)) if d.day <= as_of), None)


def _monthly_expiries(after: date, count: int) -> list[date]:
    """The next ``count`` third-Friday monthly expiries after ``after``."""
    expiries: list[date] = []
    year, month = after.year, after.month
    while len(expiries) < count:
        first = date(year, month, 1)
        third_friday = first + timedelta(days=(4 - first.weekday()) % 7 + 14)
        if third_friday > after:
            expiries.append(third_friday)
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return expiries


def _at_close(day: date) -> datetime:
    return datetime.combine(day, time(16), _NEW_YORK).astimezone(UTC)
