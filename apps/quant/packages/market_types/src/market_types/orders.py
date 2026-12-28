"""Multi-leg orders and the open trades they produce. Portable: stdlib only, Python 3.11."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime

from .market import OptionChain, OptionContract


@dataclass(frozen=True, slots=True)
class Leg:
    """One option in a combo. ``ratio`` is signed: positive buys, negative sells."""

    contract: OptionContract
    ratio: int


@dataclass(frozen=True, slots=True)
class ComboOrder:
    """Legs filled together as one unit; ``quantity`` is the number of combos."""

    legs: tuple[Leg, ...]
    quantity: int = 1

    def __post_init__(self) -> None:
        if not self.legs:
            raise ValueError("a combo order needs at least one leg")
        if self.quantity < 1:
            raise ValueError("combo quantity must be positive")

    @property
    def nearest_expiry(self) -> date:
        return min(leg.contract.expiry for leg in self.legs)

    def net_mid(self, chain: OptionChain) -> float | None:
        """Net mid price per combo: positive is a debit paid, negative a credit received."""
        total = 0.0
        for leg in self.legs:
            quote = chain.quote(leg.contract)
            if quote is None:
                return None
            total += leg.ratio * quote.mid
        return total

    def inverse(self) -> ComboOrder:
        """The order that flattens this one."""
        return ComboOrder(tuple(Leg(leg.contract, -leg.ratio) for leg in self.legs), self.quantity)


@dataclass(frozen=True, slots=True)
class Trade:
    """An open combo position, as filled."""

    id: str
    order: ComboOrder
    entry_price: float  # Net fill per combo, same sign convention as ComboOrder.net_mid.
    opened_at: datetime

    def unrealized_pnl(self, chain: OptionChain) -> float | None:
        """Per-combo P&L in option price points if the position were closed at mid now."""
        current = self.order.net_mid(chain)
        return None if current is None else current - self.entry_price
