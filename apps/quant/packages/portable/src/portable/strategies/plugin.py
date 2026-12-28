"""Strategy plugins and their discovery. Portable: runs inside QuantConnect too."""

from __future__ import annotations

import functools
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

import portable.strategies as package
from core.plugins import Plugin, discover

from .interface import Strategy


@dataclass(frozen=True, slots=True, kw_only=True)
class StrategyPlugin(Plugin):
    strategy: type[Strategy[Any]]


def strategy_plugin(strategy: type[Strategy[Any]]) -> StrategyPlugin:
    """The plugin for ``strategy``, keyed and named by the strategy itself."""
    return StrategyPlugin(key=strategy.key, name=strategy.name, strategy=strategy)


@functools.cache
def discover_strategies() -> Mapping[str, type[Strategy[Any]]]:
    """Every strategy plugin under ``portable.strategies``, by key."""
    return {key: plugin.strategy for key, plugin in discover(package, StrategyPlugin).items()}
