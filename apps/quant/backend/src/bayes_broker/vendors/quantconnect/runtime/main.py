"""QuantConnect entry point that hosts a bayes_broker algorithm inside LEAN.

Uploaded as the project's ``main.py`` (see ``bundle.py``); it never runs locally.
``LeanContext`` adapts LEAN's data and order APIs to ``AlgorithmContext`` so
algorithms stay free of any LEAN import. Python 3.11, like QuantConnect's runtime.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Any

from AlgorithmImports import Leg as LeanLeg
from AlgorithmImports import OptionContract as LeanOptionContract
from AlgorithmImports import OptionRight as LeanOptionRight
from AlgorithmImports import OrderEvent, OrderStatus, QCAlgorithm, Resolution, Slice, Symbol
from run_config import RUN

from bayes_broker.algorithms import ALGORITHMS, Algorithm
from bayes_broker.algorithms.market import (
    Greeks,
    OptionChain,
    OptionContract,
    OptionQuote,
    OptionRight,
)
from bayes_broker.algorithms.orders import ComboOrder, Trade
from bayes_broker.algorithms.serialization import from_json

_OPEN_PREFIX = "open:"
_CLOSE_PREFIX = "close:"


@dataclass(slots=True)
class _PendingCombo:
    """Leg fills of one submitted combo, accumulated until every leg has filled."""

    order: ComboOrder
    filled_legs: int = 0
    net_cost: float = 0.0

    def record(self, price: float, quantity: float, completes_leg: bool) -> None:
        self.net_cost += price * quantity
        if completes_leg:
            self.filled_legs += 1

    @property
    def complete(self) -> bool:
        return self.filled_legs == len(self.order.legs)


class LeanContext:
    """``AlgorithmContext`` backed by a running ``QCAlgorithm``."""

    def __init__(self, host: QCAlgorithm, canonical_symbols: dict[str, Symbol]) -> None:
        self._host = host
        self._canonical_symbols = canonical_symbols
        self._slice: Slice | None = None
        self._lean_symbols: dict[OptionContract, Symbol] = {}
        self._trades: dict[str, Trade] = {}
        self._closing: set[str] = set()
        self._pending: dict[str, _PendingCombo] = {}
        self._next_id = 0

    def update(self, data: Slice) -> None:
        self._slice = data

    @property
    def now(self) -> datetime:
        time: datetime = self._host.time
        return time

    def option_chain(self, underlying: str) -> OptionChain | None:
        canonical = self._canonical_symbols.get(underlying)
        if self._slice is None or canonical is None:
            return None
        lean_chain = self._slice.option_chains.get(canonical)
        if lean_chain is None:
            return None
        quotes = tuple(self._quote(underlying, contract) for contract in lean_chain)
        return OptionChain(underlying, float(lean_chain.underlying.price), quotes)

    def open_trades(self) -> Sequence[Trade]:
        return [trade for trade_id, trade in self._trades.items() if trade_id not in self._closing]

    def open(self, order: ComboOrder) -> None:
        self._next_id += 1
        tag = f"{_OPEN_PREFIX}{self._next_id}"
        self._pending[tag] = _PendingCombo(order)
        self._submit(order, tag)

    def close(self, trade: Trade) -> None:
        if trade.id in self._closing:
            return
        self._closing.add(trade.id)
        self._submit(trade.order.inverse(), f"{_CLOSE_PREFIX}{trade.id}")

    def log(self, message: str) -> None:
        self._host.log(message)

    def record_fill(self, event: OrderEvent) -> None:
        if event.status not in (OrderStatus.FILLED, OrderStatus.PARTIALLY_FILLED):
            return
        tag: str = self._host.transactions.get_order_by_id(event.order_id).tag
        if tag.startswith(_CLOSE_PREFIX):
            if event.status == OrderStatus.FILLED:
                trade_id = tag.removeprefix(_CLOSE_PREFIX)
                self._trades.pop(trade_id, None)
                self._closing.discard(trade_id)
            return
        pending = self._pending.get(tag)
        if pending is None:
            return
        pending.record(
            float(event.fill_price),
            float(event.fill_quantity),
            completes_leg=event.status == OrderStatus.FILLED,
        )
        if pending.complete:
            del self._pending[tag]
            trade_id = tag.removeprefix(_OPEN_PREFIX)
            entry_price = pending.net_cost / pending.order.quantity
            self._trades[trade_id] = Trade(trade_id, pending.order, entry_price, self.now)

    def _submit(self, order: ComboOrder, tag: str) -> None:
        legs = [LeanLeg.create(self._lean_symbols[leg.contract], leg.ratio) for leg in order.legs]
        self._host.combo_market_order(legs, order.quantity, tag=tag)

    def _quote(self, underlying: str, lean_contract: LeanOptionContract) -> OptionQuote:
        right = OptionRight.CALL if lean_contract.right == LeanOptionRight.CALL else OptionRight.PUT
        contract = OptionContract(
            underlying, lean_contract.expiry.date(), float(lean_contract.strike), right
        )
        self._lean_symbols[contract] = lean_contract.symbol
        greeks = lean_contract.greeks
        return OptionQuote(
            contract,
            bid=float(lean_contract.bid_price),
            ask=float(lean_contract.ask_price),
            implied_volatility=float(lean_contract.implied_volatility),
            greeks=Greeks(
                float(greeks.delta), float(greeks.gamma), float(greeks.theta), float(greeks.vega)
            ),
        )


class BayesBrokerAlgorithm(QCAlgorithm):
    """Configures LEAN from ``run_config.RUN`` and forwards events to the algorithm."""

    def initialize(self) -> None:
        algorithm_type = ALGORITHMS[RUN["algorithm"]]
        self._algorithm: Algorithm[Any] = algorithm_type(
            from_json(algorithm_type.parameters_type, RUN["parameters"])
        )
        self.set_start_date(date.fromisoformat(RUN["start"]))
        self.set_end_date(date.fromisoformat(RUN["end"]))
        self.set_cash(RUN["initial_cash"])

        universe = self._algorithm.universe()
        option = self.add_option(universe.underlying, Resolution.MINUTE)
        width = universe.strikes_each_side
        option.set_filter(
            lambda u: u.strikes(-width, width).expiration(universe.min_dte, universe.max_dte)
        )
        self._context = LeanContext(self, {universe.underlying: option.symbol})
        self._algorithm.on_start(self._context)

    def on_data(self, slice: Slice) -> None:
        self._context.update(slice)
        self._algorithm.on_data(self._context)

    def on_order_event(self, order_event: OrderEvent) -> None:
        self._context.record_fill(order_event)
