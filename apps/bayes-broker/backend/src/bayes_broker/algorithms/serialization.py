"""JSON round-tripping for algorithm parameters (nested dataclasses).

Used for storage, for the configuration fingerprint, and to rebuild parameters inside
vendor runtimes. Portable: stdlib only, Python 3.11.
"""

from __future__ import annotations

import dataclasses
import json
import types
import typing
from datetime import date, datetime, time
from enum import Enum
from typing import Any, TypeVar

T = TypeVar("T")

JsonData = Any  # A JSON-compatible value: dict, list, str, int, float, bool or None.


def to_json(value: object) -> JsonData:
    """A JSON-compatible form of ``value``: dataclasses become objects, enums their
    values, dates and times ISO strings, tuples lists."""
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        return {f.name: to_json(getattr(value, f.name)) for f in dataclasses.fields(value)}
    if isinstance(value, Enum):
        return to_json(value.value)
    if isinstance(value, datetime | date | time):
        return value.isoformat()
    if isinstance(value, tuple | list):
        return [to_json(item) for item in value]
    if isinstance(value, dict):
        return {str(k): to_json(v) for k, v in value.items()}
    return value


def canonical_json(value: object) -> str:
    """Deterministic JSON text: sorted keys, no whitespace. Equal values, equal text."""
    return json.dumps(to_json(value), sort_keys=True, separators=(",", ":"))


def from_json(cls: type[T], data: JsonData) -> T:
    """Rebuild a dataclass (recursively) from ``to_json`` output."""
    return typing.cast(T, _convert(cls, data))


def _convert(target: object, data: JsonData) -> object:
    if data is None:
        return None
    origin = typing.get_origin(target)
    if origin is typing.Union or origin is types.UnionType:
        options = [arg for arg in typing.get_args(target) if arg is not type(None)]
        return _convert(options[0], data) if len(options) == 1 else data
    if origin is typing.Literal:
        return data
    if origin is tuple:
        args = typing.get_args(target)
        item = args[0] if args else Any
        return tuple(_convert(item, value) for value in data)
    if origin is list:
        (item,) = typing.get_args(target) or (Any,)
        return [_convert(item, value) for value in data]
    if dataclasses.is_dataclass(target) and isinstance(target, type):
        hints = typing.get_type_hints(target)
        known = {f.name for f in dataclasses.fields(target) if f.init}
        return target(**{k: _convert(hints[k], v) for k, v in data.items() if k in known})
    if isinstance(target, type) and issubclass(target, Enum):
        return target(data)
    if target is datetime:
        return datetime.fromisoformat(data)
    if target is date:
        return date.fromisoformat(data)
    if target is time:
        return time.fromisoformat(data)
    if target is float and isinstance(data, int):
        return float(data)
    return data
