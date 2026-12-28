"""How simulated orders turn into prices and fees."""

from abc import ABC, abstractmethod
from collections.abc import Iterable
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Self, override

from bayes_broker.algorithms.market import OptionQuote
from bayes_broker.algorithms.orders import Leg


class Side(StrEnum):
    BUY = "buy"
    SELL = "sell"

    @classmethod
    def of(cls, signed_quantity: int) -> Self:
        return cls.BUY if signed_quantity > 0 else cls.SELL


class FillModel(ABC):
    """The per-share price one option leg fills at against a quote."""

    @abstractmethod
    def price(self, quote: OptionQuote, side: Side) -> float: ...


class CrossSpread(FillModel):
    """Buy at the ask, sell at the bid: what a market order pays, and the default."""

    @override
    def price(self, quote: OptionQuote, side: Side) -> float:
        return quote.ask if side is Side.BUY else quote.bid


@dataclass(frozen=True, slots=True)
class MidpointWithSlippage(FillModel):
    """Fill at the mid, worsened by ``slippage`` as a fraction of the half-spread.

    ``slippage=1.0`` is equivalent to ``CrossSpread``; ``0.0`` is a frictionless mid fill.
    """

    slippage: float = 0.25

    @override
    def price(self, quote: OptionQuote, side: Side) -> float:
        adjustment = self.slippage * (quote.ask - quote.bid) / 2
        return quote.mid + adjustment if side is Side.BUY else quote.mid - adjustment


@dataclass(frozen=True, slots=True)
class ExecutionModel:
    fill: FillModel = field(default_factory=CrossSpread)
    commission_per_contract: float = 0.65  # A typical retail per-contract rate.

    def commission(self, legs: Iterable[Leg], quantity: int) -> float:
        return self.commission_per_contract * quantity * sum(abs(leg.ratio) for leg in legs)
