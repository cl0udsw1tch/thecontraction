"""The backtester contract: something that runs a strategy over historical data.

A backtest runs either on a backtester plugin, which runs it itself (QuantConnect, in
its cloud), or on the simulator (``backtesters/simulator``) fed by a data source's
option chains. A backtester plugin is a subpackage of ``backtesters`` exposing
``PLUGIN: BacktesterPlugin``.
"""

from collections.abc import Callable
from contextlib import AsyncExitStack
from dataclasses import dataclass
from typing import Protocol

from plugin_framework import Plugin

from .types import BacktestProgress, BacktestResult, BacktestSpec, RunHandle


class Backtester(Protocol):
    @property
    def resumable(self) -> bool:
        """Whether a run outlives this process, so another worker can resume polling its
        handle; otherwise a reclaimed run is submitted again."""
        ...

    def validate(self, spec: BacktestSpec) -> None:
        """Raise ``CoverageError`` if this backtester can't run ``spec``."""
        ...

    async def submit(self, spec: BacktestSpec) -> RunHandle: ...

    async def progress(self, handle: RunHandle) -> BacktestProgress: ...

    async def result(self, handle: RunHandle) -> BacktestResult: ...


@dataclass(frozen=True, slots=True)
class BacktesterContext:
    """What backtester factories receive from the app."""

    resources: AsyncExitStack  # Register clients here so they close on shutdown.


@dataclass(frozen=True, slots=True, kw_only=True)
class BacktesterPlugin(Plugin):
    factory: Callable[[BacktesterContext], Backtester]
