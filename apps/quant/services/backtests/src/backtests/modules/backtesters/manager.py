"""Turns a configured backtest key into a backtester.

The key names either a backtester plugin (e.g. ``quantconnect``) or a data source
with option chains (e.g. ``options_dataset_hist``), which the simulator replays.
"""

from collections.abc import Mapping, Sequence
from contextlib import AsyncExitStack
from typing import Self

from backtests.modules import backtesters
from core.errors import UnknownVendorError
from core.plugins import VendorKey, VendorOption, discover
from data_sources.manager import DataSources
from data_sources.types import DataKind

from .interface import Backtester, BacktesterContext, BacktesterPlugin
from .simulator import SimulatorBacktester


class Backtesters:
    """Builds and caches backtesters. Cached because some hold per-process state (e.g.
    QuantConnect's per-project upload locks) that must be shared across requests."""

    def __init__(
        self,
        plugins: Mapping[str, BacktesterPlugin],
        data_sources: DataSources,
        resources: AsyncExitStack,
    ) -> None:
        self._plugins = plugins
        self._data_sources = data_sources
        self._context = BacktesterContext(resources=resources)
        self._built: dict[VendorKey, Backtester] = {}

    @classmethod
    def discover(cls, data_sources: DataSources, resources: AsyncExitStack) -> Self:
        return cls(discover(backtesters, BacktesterPlugin), data_sources, resources)

    def options(self) -> Sequence[VendorOption]:
        """Backtester plugins, then data sources the simulator can replay (built or planned)."""
        plugins = [
            VendorOption(VendorKey(plugin.key), plugin.name, implemented=True)
            for plugin in self._plugins.values()
        ]
        return sorted(
            [*plugins, *self._data_sources.options(DataKind.CHAINS)],
            key=lambda option: option.name.lower(),
        )

    def get(self, key: VendorKey) -> Backtester:
        if key not in self._built:
            self._built[key] = self._build(key)
        return self._built[key]

    def _build(self, key: VendorKey) -> Backtester:
        if key in self._plugins:
            return self._plugins[key].factory(self._context)
        if self._data_sources.has(key):
            return SimulatorBacktester(self._data_sources.chains(key))
        raise UnknownVendorError(f"Unknown backtester or data source {key!r}")
