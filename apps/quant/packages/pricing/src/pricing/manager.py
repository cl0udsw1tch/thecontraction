from __future__ import annotations

import pricing
from domain.plugins import discover, select

from .interface import OptionPricer, PricingPlugin


def create_pricer(key: str) -> OptionPricer:
    return select(discover(pricing, PricingPlugin), key, "pricing").factory()
