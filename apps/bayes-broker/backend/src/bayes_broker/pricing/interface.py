"""The option pricing contract.

A pricing plugin is a subpackage of ``pricing`` exposing ``PLUGIN: PricingPlugin``.
Algorithms select one by key in their configuration. Bundled into vendor runtimes
with the algorithms, so: stdlib only, Python 3.11.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Protocol

from bayes_broker.algorithms.market import Greeks, OptionRight
from bayes_broker.plugins import Plugin


@dataclass(frozen=True, slots=True, kw_only=True)
class PricingInputs:
    underlying_price: float
    strike: float
    years_to_expiry: float
    volatility: float  # Annualized, e.g. 0.18.
    right: OptionRight
    rate: float = 0.0  # Continuously compounded, annualized.
    dividend_yield: float = 0.0


class OptionPricer(Protocol):
    def price(self, inputs: PricingInputs) -> float: ...

    def greeks(self, inputs: PricingInputs) -> Greeks:
        """Delta and gamma per $1 of underlying, theta per calendar day, vega per 1.00
        of volatility (i.e. per 100 vol points)."""
        ...

    def implied_volatility(self, price: float, inputs: PricingInputs) -> float | None:
        """The volatility that reprices ``price``; ``inputs.volatility`` is ignored.
        ``None`` when no volatility in a sane range does (e.g. below intrinsic)."""
        ...


@dataclass(frozen=True, slots=True, kw_only=True)
class PricingPlugin(Plugin):
    factory: Callable[[], OptionPricer]
