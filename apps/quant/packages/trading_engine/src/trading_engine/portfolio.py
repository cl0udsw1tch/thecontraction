"""Cash, open trades and closed trades, in dollars."""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from typing import Final, Self

from market_types.json_types import JsonObject, JsonValue
from market_types.market import OptionChain, OptionContract, OptionRight
from market_types.orders import ComboOrder, Leg, Trade

from .state import (
    array,
    decode_fill,
    decode_trade,
    encode_fill,
    encode_trade,
    integer,
    number,
    obj,
    text,
)
from .types import Fill

CONTRACT_MULTIPLIER: Final = 100  # Shares per US equity option contract.


class CloseReason(StrEnum):
    SIGNAL = "signal"  # The strategy closed it, including its forced close on expiry day.
    UNCLOSED_AT_EXPIRY = "unclosed_at_expiry"  # It couldn't be traded out (no quotes).


@dataclass(frozen=True, slots=True)
class ClosedTrade:
    trade: Trade
    exit_price: float  # Net per-combo value at close, same sign convention as entry_price.
    closed_at: datetime
    commission: float  # Opening plus closing.
    reason: CloseReason

    @property
    def pnl(self) -> float:
        points = self.exit_price - self.trade.entry_price
        return points * self.trade.order.quantity * CONTRACT_MULTIPLIER - self.commission


class Portfolio:
    """Tracks cash and trades as orders fill.

    Prices are per-share option prices; dollar amounts apply the contract
    multiplier. A trade's value uses the same sign convention as its entry
    price (positive is a long position's worth, negative a short's liability).
    """

    def __init__(self, cash: float) -> None:
        self._cash = cash
        self._open: dict[str, Trade] = {}
        self._entry_commission: dict[str, float] = {}
        self._collateral: dict[str, float] = {}
        self._marks: dict[str, float] = {}
        self._closed: list[ClosedTrade] = []
        self._fills: list[Fill] = []
        self._orders = 0
        self._next_id = 0

    @property
    def cash(self) -> float:
        return self._cash

    @property
    def open_trades(self) -> tuple[Trade, ...]:
        return tuple(self._open.values())

    @property
    def closed_trades(self) -> Sequence[ClosedTrade]:
        return tuple(self._closed)

    @property
    def fills(self) -> Sequence[Fill]:
        return tuple(self._fills)

    @property
    def next_trade_id(self) -> str:
        """The id the next opened trade gets, so its order can be named before it fills."""
        return str(self._next_id + 1)

    @property
    def order_count(self) -> int:
        return self._orders

    @property
    def committed_collateral(self) -> float:
        return sum(self._collateral.values())

    @property
    def equity(self) -> float:
        open_value = sum(
            self._marks[trade.id] * trade.order.quantity * CONTRACT_MULTIPLIER
            for trade in self._open.values()
        )
        return self._cash + open_value

    def open(
        self,
        order: ComboOrder,
        leg_prices: Sequence[float],
        commission: float,
        collateral: float,
        time: datetime,
    ) -> Trade:
        self._next_id += 1
        entry_price = _net_price(order.legs, leg_prices)
        trade = Trade(str(self._next_id), order, entry_price, time)
        self._cash -= entry_price * order.quantity * CONTRACT_MULTIPLIER + commission
        self._record_fills(order.legs, leg_prices, order.quantity, time, closing=False)
        self._open[trade.id] = trade
        self._entry_commission[trade.id] = commission
        self._collateral[trade.id] = collateral
        self._marks[trade.id] = entry_price
        self._orders += 1
        return trade

    def close(
        self,
        trade: Trade,
        leg_prices: Sequence[float],
        commission: float,
        time: datetime,
        reason: CloseReason,
    ) -> ClosedTrade:
        exit_price = _net_price(trade.order.legs, leg_prices)
        self._cash += exit_price * trade.order.quantity * CONTRACT_MULTIPLIER - commission
        self._record_fills(trade.order.legs, leg_prices, trade.order.quantity, time, closing=True)
        closed = ClosedTrade(
            trade,
            exit_price,
            time,
            self._entry_commission.pop(trade.id) + commission,
            reason,
        )
        del self._open[trade.id]
        del self._marks[trade.id]
        del self._collateral[trade.id]
        self._closed.append(closed)
        self._orders += 1
        return closed

    def state(self) -> JsonObject:
        """The books as JSON; ``from_state`` reads them back."""
        open_trades: list[JsonValue] = [
            {
                "trade": encode_trade(trade),
                "entry_commission": self._entry_commission[trade.id],
                "collateral": self._collateral[trade.id],
                "mark": self._marks[trade.id],
            }
            for trade in self._open.values()
        ]
        closed: list[JsonValue] = [
            {
                "trade": encode_trade(closed_trade.trade),
                "exit_price": closed_trade.exit_price,
                "closed_at": closed_trade.closed_at.isoformat(),
                "commission": closed_trade.commission,
                "reason": closed_trade.reason.value,
            }
            for closed_trade in self._closed
        ]
        return {
            "cash": self._cash,
            "next_id": self._next_id,
            "orders": self._orders,
            "open": open_trades,
            "closed": closed,
            "fills": [encode_fill(fill) for fill in self._fills],
        }

    @classmethod
    def from_state(cls, state: JsonObject) -> Self:
        portfolio = cls(number(state["cash"]))
        portfolio._next_id = integer(state["next_id"])
        portfolio._orders = integer(state["orders"])
        for entry in map(obj, array(state["open"])):
            trade = decode_trade(entry["trade"])
            portfolio._open[trade.id] = trade
            portfolio._entry_commission[trade.id] = number(entry["entry_commission"])
            portfolio._collateral[trade.id] = number(entry["collateral"])
            portfolio._marks[trade.id] = number(entry["mark"])
        for entry in map(obj, array(state["closed"])):
            portfolio._closed.append(
                ClosedTrade(
                    decode_trade(entry["trade"]),
                    number(entry["exit_price"]),
                    datetime.fromisoformat(text(entry["closed_at"])),
                    number(entry["commission"]),
                    CloseReason(text(entry["reason"])),
                )
            )
        portfolio._fills.extend(decode_fill(fill) for fill in array(state["fills"]))
        return portfolio

    def can_open(self, entry_cost: float, collateral: float) -> bool:
        """Whether cash covers the entry cost plus every open trade's collateral."""
        return self._cash - entry_cost - self.committed_collateral - collateral >= 0

    def mark(self, chain: OptionChain) -> None:
        """Revalue open trades at mid. A trade with a missing quote keeps its last value."""
        for trade in self._open.values():
            value = trade.order.net_mid(chain)
            if value is not None:
                self._marks[trade.id] = value

    def _record_fills(
        self,
        legs: Sequence[Leg],
        prices: Sequence[float],
        quantity: int,
        time: datetime,
        *,
        closing: bool,
    ) -> None:
        direction = -1 if closing else 1
        self._fills.extend(
            Fill(time, occ_symbol(leg.contract), direction * leg.ratio * quantity, price)
            for leg, price in zip(legs, prices, strict=True)
        )


def occ_symbol(contract: OptionContract) -> str:
    """OCC/OSI option symbol, e.g. ``SPY   240216P00440000``."""
    right = "C" if contract.right is OptionRight.CALL else "P"
    strike = round(contract.strike * 1000)
    return f"{contract.underlying:<6}{contract.expiry:%y%m%d}{right}{strike:08d}"


def _net_price(legs: Sequence[Leg], prices: Sequence[float]) -> float:
    return sum(leg.ratio * price for leg, price in zip(legs, prices, strict=True))
