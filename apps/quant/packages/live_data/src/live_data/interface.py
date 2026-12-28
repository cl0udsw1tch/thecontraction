"""The live data contract: real-time option chains.

A live source plugin is a subpackage of ``live_data`` exposing ``PLUGIN: LiveSourcePlugin``.
Its ``streams`` factory builds a ``ChainStream``; a plugin without one is planned. A vendor
that also sells history appears in ``historical_data`` too, one plugin per component.
"""

from collections.abc import AsyncIterator, Callable
from contextlib import AsyncExitStack
from dataclasses import dataclass
from typing import Protocol

from market_types.market import ChainSnapshot
from plugin_framework import Plugin


@dataclass(frozen=True, slots=True)
class ChainSubscription:
    """The chains a live trading job trades: underlyings, and expiries up to ``max_dte`` days."""

    underlyings: frozenset[str]
    max_dte: int


class ChainStream(Protocol):
    """Real-time chain snapshots, one per update, until the iterator is closed."""

    def subscribe(self, subscription: ChainSubscription) -> AsyncIterator[ChainSnapshot]: ...


@dataclass(frozen=True, slots=True)
class LiveSourceContext:
    """What live source factories receive from the app."""

    resources: AsyncExitStack  # Register connections here so they close on shutdown.


type ChainStreamFactory = Callable[[LiveSourceContext], ChainStream]


@dataclass(frozen=True, slots=True, kw_only=True)
class LiveSourcePlugin(Plugin):
    streams: ChainStreamFactory | None = None

    @property
    def implemented(self) -> bool:
        return self.streams is not None
