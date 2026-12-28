"""The broker contract: an account the trading engine's orders execute in.

A broker plugin is a subpackage of ``brokers`` exposing ``PLUGIN: BrokerPlugin``. For
each account mode it supports it builds a ``trading_engine.Venue``: ``paper`` a simulated
account over held data, ``live`` the broker's real account. A plugin with neither is
planned: listed so the UI can show it as coming.
"""

from collections.abc import Callable
from contextlib import AsyncExitStack
from dataclasses import dataclass

from plugin_framework import Plugin
from trading_engine.venue import Venue


@dataclass(frozen=True, slots=True)
class BrokerContext:
    """What broker factories receive from the worker."""

    resources: AsyncExitStack  # Register clients here so they close on shutdown.


type VenueFactory = Callable[[BrokerContext], Venue]


@dataclass(frozen=True, slots=True, kw_only=True)
class BrokerPlugin(Plugin):
    paper: VenueFactory | None = None  # None: no paper account (yet).
    live: VenueFactory | None = None  # None: no live account (yet).
