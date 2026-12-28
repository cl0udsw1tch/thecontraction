"""Black-Scholes-Merton for European options with a continuous dividend yield."""

from __future__ import annotations

import math
from typing import Final

from bayes_broker.algorithms.market import Greeks, OptionRight
from bayes_broker.pricing.interface import OptionPricer, PricingInputs

_DAYS_PER_YEAR: Final = 365.0
_VOL_BOUNDS: Final = (1e-4, 5.0)
_TOLERANCE: Final = 1e-6


class BlackScholesMerton(OptionPricer):
    def price(self, inputs: PricingInputs) -> float:
        if inputs.years_to_expiry <= 0 or inputs.volatility <= 0:
            return _intrinsic(inputs)
        d1, d2 = _d1_d2(inputs)
        s, k, t = inputs.underlying_price, inputs.strike, inputs.years_to_expiry
        spot = s * math.exp(-inputs.dividend_yield * t)
        discount = k * math.exp(-inputs.rate * t)
        if inputs.right is OptionRight.CALL:
            return spot * _cdf(d1) - discount * _cdf(d2)
        return discount * _cdf(-d2) - spot * _cdf(-d1)

    def greeks(self, inputs: PricingInputs) -> Greeks:
        if inputs.years_to_expiry <= 0 or inputs.volatility <= 0:
            in_the_money = _intrinsic(inputs) > 0
            sign = 1.0 if inputs.right is OptionRight.CALL else -1.0
            return Greeks(sign if in_the_money else 0.0, 0.0, 0.0, 0.0)
        d1, d2 = _d1_d2(inputs)
        s, k, t = inputs.underlying_price, inputs.strike, inputs.years_to_expiry
        r, q, sigma = inputs.rate, inputs.dividend_yield, inputs.volatility
        carry, discount = math.exp(-q * t), math.exp(-r * t)
        gamma = carry * _pdf(d1) / (s * sigma * math.sqrt(t))
        vega = s * carry * _pdf(d1) * math.sqrt(t)
        decay = -s * carry * _pdf(d1) * sigma / (2 * math.sqrt(t))
        if inputs.right is OptionRight.CALL:
            delta = carry * _cdf(d1)
            theta = decay - r * k * discount * _cdf(d2) + q * s * carry * _cdf(d1)
        else:
            delta = carry * (_cdf(d1) - 1)
            theta = decay + r * k * discount * _cdf(-d2) - q * s * carry * _cdf(-d1)
        return Greeks(delta, gamma, theta / _DAYS_PER_YEAR, vega)

    def implied_volatility(self, price: float, inputs: PricingInputs) -> float | None:
        low, high = _VOL_BOUNDS
        if inputs.years_to_expiry <= 0 or price < _intrinsic(inputs) - _TOLERANCE:
            return None

        def priced(sigma: float) -> float:
            return self.price(_with_volatility(inputs, sigma))

        if not priced(low) - _TOLERANCE <= price <= priced(high) + _TOLERANCE:
            return None
        # Price is monotonic in volatility, so bisection always converges.
        for _ in range(100):
            middle = (low + high) / 2
            if priced(middle) < price:
                low = middle
            else:
                high = middle
            if high - low < _TOLERANCE:
                break
        return (low + high) / 2


def _d1_d2(inputs: PricingInputs) -> tuple[float, float]:
    s, k, t = inputs.underlying_price, inputs.strike, inputs.years_to_expiry
    sigma = inputs.volatility
    d1 = (math.log(s / k) + (inputs.rate - inputs.dividend_yield + sigma**2 / 2) * t) / (
        sigma * math.sqrt(t)
    )
    return d1, d1 - sigma * math.sqrt(t)


def _intrinsic(inputs: PricingInputs) -> float:
    if inputs.right is OptionRight.CALL:
        return max(inputs.underlying_price - inputs.strike, 0.0)
    return max(inputs.strike - inputs.underlying_price, 0.0)


def _with_volatility(inputs: PricingInputs, volatility: float) -> PricingInputs:
    return PricingInputs(
        underlying_price=inputs.underlying_price,
        strike=inputs.strike,
        years_to_expiry=inputs.years_to_expiry,
        volatility=volatility,
        right=inputs.right,
        rate=inputs.rate,
        dividend_yield=inputs.dividend_yield,
    )


def _cdf(x: float) -> float:
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def _pdf(x: float) -> float:
    return math.exp(-(x**2) / 2) / math.sqrt(2 * math.pi)
