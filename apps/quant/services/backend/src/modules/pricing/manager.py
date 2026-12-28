from __future__ import annotations

from modules import pricing
from plugins import discover, select

from .interface import OptionPricer, PricingPlugin


def create_pricer(key: str) -> OptionPricer:
    return select(discover(pricing, PricingPlugin), key, "pricing").factory()
