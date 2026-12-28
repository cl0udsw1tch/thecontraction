"""Discovers historical source plugins and builds them by key."""

from collections.abc import Mapping, Sequence
from contextlib import AsyncExitStack
from typing import Self

import historical_data
from domain.errors import UnknownVendorError, VendorNotImplementedError
from domain.plugins import VendorKey, VendorOption, discover
from object_store.interface import ObjectStore

from .interface import ChainSource, HistoricalSourceContext, HistoricalSourcePlugin, HistorySource
from .types import DataKind

_LABELS = {DataKind.CHAINS: "option chains", DataKind.HISTORY: "historical data"}


class HistoricalSources:
    """Builds and caches data sources. Clients they open are registered on
    ``resources``, which the app closes on shutdown."""

    def __init__(
        self,
        plugins: Mapping[str, HistoricalSourcePlugin],
        store: ObjectStore,
        resources: AsyncExitStack,
    ) -> None:
        self._plugins = plugins
        self._context = HistoricalSourceContext(store=store, resources=resources)
        self._chains: dict[VendorKey, ChainSource] = {}
        self._history: dict[VendorKey, HistorySource] = {}

    @classmethod
    def discover(cls, store: ObjectStore, resources: AsyncExitStack) -> Self:
        return cls(discover(historical_data, HistoricalSourcePlugin), store, resources)

    def options(self, kind: DataKind) -> Sequence[VendorOption]:
        """Sources that serve ``kind``, and those that plan to."""
        return [
            VendorOption(VendorKey(plugin.key), plugin.name, plugin.provides(kind))
            for plugin in sorted(self._plugins.values(), key=lambda p: p.name.lower())
            if plugin.provides(kind) or kind in plugin.planned
        ]

    def history_options(self) -> Sequence[VendorOption]:
        return [option for option in self.options(DataKind.HISTORY) if option.implemented]

    def has(self, key: VendorKey) -> bool:
        return key in self._plugins

    def chains(self, key: VendorKey) -> ChainSource:
        if key not in self._chains:
            plugin = self._plugin(key)
            if plugin.chains is None:
                raise self._missing(plugin, DataKind.CHAINS)
            self._chains[key] = plugin.chains(self._context)
        return self._chains[key]

    def history(self, key: VendorKey) -> HistorySource:
        if key not in self._history:
            plugin = self._plugin(key)
            if plugin.history is None:
                raise self._missing(plugin, DataKind.HISTORY)
            self._history[key] = plugin.history(self._context)
        return self._history[key]

    def _plugin(self, key: VendorKey) -> HistoricalSourcePlugin:
        try:
            return self._plugins[key]
        except KeyError:
            raise UnknownVendorError(f"Unknown data source {key!r}") from None

    def _missing(
        self, plugin: HistoricalSourcePlugin, kind: DataKind
    ) -> UnknownVendorError | VendorNotImplementedError:
        if kind in plugin.planned:
            return VendorNotImplementedError(plugin.name, _LABELS[kind])
        return UnknownVendorError(f"{plugin.name} doesn't offer {_LABELS[kind]}")
