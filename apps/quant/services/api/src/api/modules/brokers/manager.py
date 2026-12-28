"""Discovers broker plugins and builds them by key."""

from collections.abc import Mapping, Sequence
from contextlib import AsyncExitStack
from typing import Self

from api.modules import brokers
from core.errors import UnknownVendorError, VendorNotImplementedError
from core.plugins import VendorKey, VendorOption, discover

from .interface import Broker, BrokerContext, BrokerPlugin


class Brokers:
    """Builds and caches brokers."""

    def __init__(self, plugins: Mapping[str, BrokerPlugin], resources: AsyncExitStack) -> None:
        self._plugins = plugins
        self._context = BrokerContext(resources=resources)
        self._built: dict[VendorKey, Broker] = {}

    @classmethod
    def discover(cls, resources: AsyncExitStack) -> Self:
        return cls(discover(brokers, BrokerPlugin), resources)

    def options(self) -> Sequence[VendorOption]:
        return [
            VendorOption(VendorKey(plugin.key), plugin.name, plugin.factory is not None)
            for plugin in sorted(self._plugins.values(), key=lambda p: p.name.lower())
        ]

    def get(self, key: VendorKey) -> Broker:
        if key not in self._built:
            try:
                plugin = self._plugins[key]
            except KeyError:
                raise UnknownVendorError(f"Unknown broker {key!r}") from None
            if plugin.factory is None:
                raise VendorNotImplementedError(plugin.name, "paper trading")
            self._built[key] = plugin.factory(self._context)
        return self._built[key]
