"""Collateral for multi-leg orders, so short legs are always covered by cash."""

from bayes_broker.algorithms.market import OptionContract, OptionRight
from bayes_broker.algorithms.orders import ComboOrder

from .portfolio import CONTRACT_MULTIPLIER


def collateral(order: ComboOrder) -> float | None:
    """Cash reserved against ``order``'s worst-case payout at expiry, in dollars.

    At expiry the legs pay ``sum(ratio * intrinsic(S))`` per share for an underlying
    price ``S``. That payoff is piecewise linear with kinks at the strikes, so its
    minimum over all prices is at zero, at a strike, or unbounded as ``S`` grows when
    the order is net short calls. The account must be able to pay the most negative
    value: a vertical or iron condor reserves its wing width, a long option nothing,
    a cash-secured put its strike. Unbounded loss returns ``None`` and isn't supported.
    """
    net_calls = sum(leg.ratio for leg in order.legs if leg.contract.right is OptionRight.CALL)
    if net_calls < 0:
        return None
    prices = {0.0, *(leg.contract.strike for leg in order.legs)}
    worst = min(
        sum(leg.ratio * intrinsic(leg.contract, price) for leg in order.legs) for price in prices
    )
    return max(0.0, -worst) * order.quantity * CONTRACT_MULTIPLIER


def intrinsic(contract: OptionContract, underlying_price: float) -> float:
    if contract.right is OptionRight.CALL:
        return max(underlying_price - contract.strike, 0.0)
    return max(contract.strike - underlying_price, 0.0)
