from __future__ import annotations

from bayes_broker import pricing
from bayes_broker.plugins import discover, select

from .interface import OptionPricer, PricingPlugin


def create_pricer(key: str) -> OptionPricer:
    return select(discover(pricing, PricingPlugin), key, "pricing").factory()
