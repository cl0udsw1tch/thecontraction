"""Discovers broker plugins and builds their venues by key and account mode."""

from collections.abc import Mapping, Sequence
from contextlib import AsyncExitStack
from typing import Self

from deployment_jobs.models import AccountMode
from domain.errors import UnknownVendorError, VendorNotImplementedError
from domain.plugins import VendorKey, VendorOption, discover
from trading_engine.modules import brokers
from trading_loop.venue import Venue

from .interface import BrokerContext, BrokerPlugin, VenueFactory


class Brokers:
    """Builds and caches venues: one per broker and mode, shared by its deployments."""

    def __init__(self, plugins: Mapping[str, BrokerPlugin], resources: AsyncExitStack) -> None:
        self._plugins = plugins
        self._context = BrokerContext(resources=resources)
        self._built: dict[tuple[VendorKey, AccountMode], Venue] = {}

    @classmethod
    def discover(cls, resources: AsyncExitStack) -> Self:
        return cls(discover(brokers, BrokerPlugin), resources)

    def options(self, mode: AccountMode) -> Sequence[VendorOption]:
        return [
            VendorOption(VendorKey(plugin.key), plugin.name, _factory(plugin, mode) is not None)
            for plugin in sorted(self._plugins.values(), key=lambda p: p.name.lower())
        ]

    def venue(self, key: VendorKey, mode: AccountMode) -> Venue:
        if (key, mode) not in self._built:
            try:
                plugin = self._plugins[key]
            except KeyError:
                raise UnknownVendorError(f"Unknown broker {key!r}") from None
            factory = _factory(plugin, mode)
            if factory is None:
                raise VendorNotImplementedError(plugin.name, f"{mode} trading")
            self._built[key, mode] = factory(self._context)
        return self._built[key, mode]


def _factory(plugin: BrokerPlugin, mode: AccountMode) -> VenueFactory | None:
    return plugin.paper if mode is AccountMode.PAPER else plugin.live
