"""Discovers live source plugins and builds them by key."""

from collections.abc import Mapping, Sequence
from contextlib import AsyncExitStack
from typing import Self

import live_data
from errors import UnknownVendorError, VendorNotImplementedError
from plugin_framework import VendorKey, VendorOption, discover

from .interface import ChainStream, LiveSourceContext, LiveSourcePlugin


class LiveSources:
    """Builds and caches live chain streams. Connections they open are registered on
    ``resources``, which the app closes on shutdown."""

    def __init__(self, plugins: Mapping[str, LiveSourcePlugin], resources: AsyncExitStack) -> None:
        self._plugins = plugins
        self._context = LiveSourceContext(resources=resources)
        self._streams: dict[VendorKey, ChainStream] = {}

    @classmethod
    def discover(cls, resources: AsyncExitStack) -> Self:
        return cls(discover(live_data, LiveSourcePlugin), resources)

    def options(self) -> Sequence[VendorOption]:
        """Every live source, planned ones with ``implemented=False``."""
        return [
            VendorOption(VendorKey(plugin.key), plugin.name, plugin.implemented)
            for plugin in sorted(self._plugins.values(), key=lambda p: p.name.lower())
        ]

    def has(self, key: VendorKey) -> bool:
        return key in self._plugins

    def stream(self, key: VendorKey) -> ChainStream:
        if key not in self._streams:
            try:
                plugin = self._plugins[key]
            except KeyError:
                raise UnknownVendorError(f"Unknown live data source {key!r}") from None
            if plugin.streams is None:
                raise VendorNotImplementedError(plugin.name, "live option chains")
            self._streams[key] = plugin.streams(self._context)
        return self._streams[key]

    def require(self, key: VendorKey) -> None:
        """Raise unless ``key`` is a live source that's built; nothing is connected."""
        try:
            plugin = self._plugins[key]
        except KeyError:
            raise UnknownVendorError(f"Unknown live data source {key!r}") from None
        if not plugin.implemented:
            raise VendorNotImplementedError(plugin.name, "live option chains")
