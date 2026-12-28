from __future__ import annotations

from bayes_broker.pricing.interface import PricingPlugin

from .model import BlackScholesMerton

PLUGIN = PricingPlugin(key="black_scholes", name="Black-Scholes-Merton", factory=BlackScholesMerton)
