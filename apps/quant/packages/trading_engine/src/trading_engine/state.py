"""Saving and restoring the engine's books as JSON, so a live trading job that loses its
worker resumes from its last checkpoint instead of starting over.

Only what the books need is saved: cash, open and closed trades, fills, equity readings.
A strategy's own working state (e.g. a filter's estimates) isn't; it rebuilds from the
data stream after a restart.
"""

from datetime import datetime
from typing import Final

from market_types.json_types import JsonObject, JsonValue
from market_types.market import OptionContract
from market_types.orders import ComboOrder, Leg, Trade

from .types import EquityPoint, Fill

VERSION: Final = 1


class CorruptStateError(ValueError):
    """A saved state that doesn't have the shape this version writes."""


def obj(value: JsonValue) -> JsonObject:
    if not isinstance(value, dict):
        raise CorruptStateError(f"Expected an object, found {type(value).__name__}")
    return value


def array(value: JsonValue) -> list[JsonValue]:
    if not isinstance(value, list):
        raise CorruptStateError(f"Expected a list, found {type(value).__name__}")
    return value


def number(value: JsonValue) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise CorruptStateError(f"Expected a number, found {type(value).__name__}")
    return float(value)


def integer(value: JsonValue) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise CorruptStateError(f"Expected an integer, found {type(value).__name__}")
    return value


def text(value: JsonValue) -> str:
    if not isinstance(value, str):
        raise CorruptStateError(f"Expected text, found {type(value).__name__}")
    return value


def encode_order(order: ComboOrder) -> JsonObject:
    legs: list[JsonValue] = [
        {"symbol": leg.contract.symbol, "ratio": leg.ratio} for leg in order.legs
    ]
    return {"legs": legs, "quantity": order.quantity}


def decode_order(data: JsonValue) -> ComboOrder:
    fields = obj(data)
    legs = tuple(
        Leg(OptionContract.from_symbol(text(leg["symbol"])), integer(leg["ratio"]))
        for leg in map(obj, array(fields["legs"]))
    )
    return ComboOrder(legs, integer(fields["quantity"]))


def encode_trade(trade: Trade) -> JsonObject:
    return {
        "id": trade.id,
        "order": encode_order(trade.order),
        "entry_price": trade.entry_price,
        "opened_at": trade.opened_at.isoformat(),
    }


def decode_trade(data: JsonValue) -> Trade:
    fields = obj(data)
    return Trade(
        text(fields["id"]),
        decode_order(fields["order"]),
        number(fields["entry_price"]),
        datetime.fromisoformat(text(fields["opened_at"])),
    )


def encode_fill(fill: Fill) -> JsonObject:
    return {
        "time": fill.time.isoformat(),
        "symbol": fill.symbol,
        "quantity": fill.quantity,
        "price": fill.price,
    }


def decode_fill(data: JsonValue) -> Fill:
    fields = obj(data)
    return Fill(
        datetime.fromisoformat(text(fields["time"])),
        text(fields["symbol"]),
        number(fields["quantity"]),
        number(fields["price"]),
    )


def encode_equity(point: EquityPoint) -> JsonObject:
    return {"time": point.time.isoformat(), "equity": point.equity}


def decode_equity(data: JsonValue) -> EquityPoint:
    fields = obj(data)
    return EquityPoint(datetime.fromisoformat(text(fields["time"])), number(fields["equity"]))
