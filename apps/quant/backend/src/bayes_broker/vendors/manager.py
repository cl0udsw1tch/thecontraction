"""The single entry point for choosing a vendor.

Discovers vendor plugins and turns a configured vendor key into an engine. Services
depend only on the ports this returns, never on a concrete vendor.
"""

from collections.abc import Callable, Mapping, Sequence
from contextlib import AsyncExitStack
from dataclasses import dataclass
from types import TracebackType
from typing import Self

from bayes_broker import vendors
from bayes_broker.engine import LocalBacktestEngine
from bayes_broker.plugins import discover
from bayes_broker.storage.interface import ObjectStore

from .errors import UnknownVendorError, VendorNotImplementedError
from .interface import (
    BacktestEngine,
    Capability,
    HistorySource,
    PaperTradingEngine,
    VendorContext,
    VendorKey,
    VendorPlugin,
)

# A vendor offers backtests either by running them itself or by supplying data the
# local engine runs on.
_BACKTEST_CAPABILITIES = frozenset({Capability.BACKTESTING, Capability.MARKET_DATA})
_PAPER_TRADING_CAPABILITIES = frozenset({Capability.PAPER_TRADING})
_HISTORY_CAPABILITIES = frozenset({Capability.HISTORY})


@dataclass(frozen=True, slots=True)
class VendorOption:
    key: VendorKey
    name: str
    implemented: bool


class VendorManager:
    """Builds and caches vendor engines, and owns the resources they open.

    Use as an async context manager so clients are closed on shutdown. Engines are
    cached because some hold per-process state (e.g. QuantConnect's per-project
    upload locks) that must be shared across requests.
    """

    def __init__(self, plugins: Mapping[str, VendorPlugin], store: ObjectStore) -> None:
        self._plugins = plugins
        self._resources = AsyncExitStack()
        self._context = VendorContext(store=store, resources=self._resources)
        self._backtest_engines: dict[VendorKey, BacktestEngine] = {}
        self._paper_trading_engines: dict[VendorKey, PaperTradingEngine] = {}
        self._history_sources: dict[VendorKey, HistorySource] = {}

    @classmethod
    def discover(cls, store: ObjectStore) -> Self:
        return cls(discover(vendors, VendorPlugin), store)

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        await self._resources.aclose()

    def backtest_options(self) -> Sequence[VendorOption]:
        return self._options(_BACKTEST_CAPABILITIES)

    def paper_trading_options(self) -> Sequence[VendorOption]:
        return self._options(_PAPER_TRADING_CAPABILITIES)

    def history_options(self) -> Sequence[VendorOption]:
        return [option for option in self._options(_HISTORY_CAPABILITIES) if option.implemented]

    def history_source(self, key: VendorKey) -> HistorySource:
        if key not in self._history_sources:
            plugin = self._plugin(key)
            if plugin.history is None:
                raise self._missing(plugin, Capability.HISTORY, "historical data")
            self._history_sources[key] = plugin.history(self._context)
        return self._history_sources[key]

    def backtest_engine(self, key: VendorKey) -> BacktestEngine:
        if key not in self._backtest_engines:
            self._backtest_engines[key] = self._build_backtest_engine(self._plugin(key))
        return self._backtest_engines[key]

    def paper_trading_engine(self, key: VendorKey) -> PaperTradingEngine:
        if key not in self._paper_trading_engines:
            plugin = self._plugin(key)
            factory = plugin.paper_trading_engine
            if factory is None:
                raise self._missing(plugin, Capability.PAPER_TRADING, "paper trading")
            self._paper_trading_engines[key] = factory(self._context)
        return self._paper_trading_engines[key]

    def _build_backtest_engine(self, plugin: VendorPlugin) -> BacktestEngine:
        if plugin.backtest_engine is not None:
            return plugin.backtest_engine(self._context)
        if plugin.market_data is not None:
            return LocalBacktestEngine(plugin.market_data(self._context))
        raise self._missing(plugin, Capability.MARKET_DATA, "backtesting")

    def _options(self, capabilities: frozenset[Capability]) -> Sequence[VendorOption]:
        return [
            VendorOption(
                key=VendorKey(plugin.key),
                name=plugin.name,
                implemented=any(plugin.provides(c) for c in capabilities),
            )
            for plugin in sorted(self._plugins.values(), key=lambda p: p.name.lower())
            if any(plugin.provides(c) for c in capabilities) or capabilities & plugin.planned
        ]

    def _plugin(self, key: VendorKey) -> VendorPlugin:
        try:
            return self._plugins[key]
        except KeyError:
            raise UnknownVendorError(f"Unknown vendor {key!r}") from None

    def _missing(
        self, plugin: VendorPlugin, capability: Capability, label: str
    ) -> UnknownVendorError | VendorNotImplementedError:
        if capability in plugin.planned or (
            capability is Capability.MARKET_DATA and Capability.BACKTESTING in plugin.planned
        ):
            return VendorNotImplementedError(plugin.name, label)
        return UnknownVendorError(f"{plugin.name} doesn't offer {label}")


type VendorManagerFactory = Callable[[ObjectStore], VendorManager]
