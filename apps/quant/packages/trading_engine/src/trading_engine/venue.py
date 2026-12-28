"""Where the loop's orders execute: a simulated venue over the replayed quotes, or a broker.

The loop asks a venue twice per order: ``estimate`` prices it against the current chain
(for the buying-power check, and settling trades the data stopped quoting), then
``execute`` sends it and reports what actually filled.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import datetime
from typing import Protocol, override

from market_types.market import OptionChain
from market_types.orders import Leg

from .execution import ExecutionModel, Side


@dataclass(frozen=True, slots=True)
class Execution:
    prices: tuple[float, ...]  # Per leg, per share.
    commission: float  # For the whole order, in dollars.


@dataclass(frozen=True, slots=True, kw_only=True)
class OrderTicket:
    # Stable for a given trade and side: sending the same ticket twice (e.g. after a
    # restart) must not fill twice.
    order_id: str
    legs: tuple[Leg, ...]
    quantity: int
    closing: bool  # Closing reverses each leg's side.
    time: datetime


class Venue(Protocol):
    def estimate(
        self, legs: Sequence[Leg], quantity: int, chain: OptionChain, *, closing: bool
    ) -> Execution | None:
        """The expected execution against ``chain``'s quotes; ``None`` if a leg is unquoted."""
        ...

    async def execute(self, ticket: OrderTicket, chain: OptionChain) -> Execution | None:
        """Send the order; what filled, or ``None`` if it didn't.

        A live venue must be idempotent in ``ticket.order_id``: a ticket it has already
        sent (the worker restarted before recording the fill) must not place a second
        order, but report the first one's outcome. Brokers do this with a client order id.
        """
        ...


@dataclass(frozen=True, slots=True)
class SimulatedVenue(Venue):
    """Fills every order at once against the snapshot that triggered it, at the
    execution model's price."""

    execution: ExecutionModel = field(default_factory=ExecutionModel)

    @override
    def estimate(
        self, legs: Sequence[Leg], quantity: int, chain: OptionChain, *, closing: bool
    ) -> Execution | None:
        prices: list[float] = []
        for leg in legs:
            quote = chain.quote(leg.contract)
            if quote is None:
                return None
            signed_quantity = -leg.ratio if closing else leg.ratio
            prices.append(self.execution.fill.price(quote, Side.of(signed_quantity)))
        return Execution(tuple(prices), self.execution.commission(legs, quantity))

    @override
    async def execute(self, ticket: OrderTicket, chain: OptionChain) -> Execution | None:
        return self.estimate(ticket.legs, ticket.quantity, chain, closing=ticket.closing)
