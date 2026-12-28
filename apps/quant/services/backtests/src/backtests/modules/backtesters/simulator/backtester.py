import asyncio
import uuid
from dataclasses import dataclass
from typing import Final, override

from backtests.modules.backtesters.interface import Backtester
from backtests.modules.backtesters.types import (
    BacktestProgress,
    BacktestResult,
    BacktestSpec,
    RunHandle,
    RunStatus,
)
from core.errors import CoverageError, VendorRequestError
from data_sources.interface import ChainSource
from data_sources.types import ChainRequest
from portable.strategies.plugin import discover_strategies
from trading import ExecutionModel, SimulatedVenue, TradingLoop

# Snapshots processed between yields to the event loop, so a long replay doesn't
# starve the worker's other runs and its lease renewals.
_STEPS_PER_YIELD: Final = 50


@dataclass(slots=True)
class _Run:
    simulation: TradingLoop
    task: asyncio.Task[None]


class SimulatorBacktester(Backtester):
    """Runs backtests in-process by feeding a data source's chain snapshots through a
    ``TradingLoop`` on a simulated venue. This is how data-only vendors become usable.

    Runs live in memory: a handle doesn't survive a process restart.
    """

    def __init__(self, market_data: ChainSource, execution: ExecutionModel | None = None) -> None:
        self._market_data = market_data
        self._execution = execution or ExecutionModel()
        self._runs: dict[RunHandle, _Run] = {}

    @property
    @override
    def resumable(self) -> bool:
        return False  # Runs live in this process's memory.

    @override
    def validate(self, spec: BacktestSpec) -> None:
        coverage = self._market_data.coverage
        name = self._market_data.name
        underlying = spec.parameters.underlying
        if coverage.underlyings is not None and underlying not in coverage.underlyings:
            covered = ", ".join(sorted(coverage.underlyings))
            raise CoverageError(f"{name} doesn't cover {underlying} (covers {covered})")
        if coverage.start is not None and spec.start < coverage.start:
            raise CoverageError(f"{name} data starts {coverage.start:%Y-%m-%d}")
        if coverage.end is not None and spec.end > coverage.end:
            raise CoverageError(f"{name} data ends {coverage.end:%Y-%m-%d}")

    @override
    async def submit(self, spec: BacktestSpec) -> RunHandle:
        self.validate(spec)
        strategy = discover_strategies()[spec.strategy_key](spec.parameters)
        simulation = TradingLoop(
            strategy,
            spec.initial_cash,
            SimulatedVenue(self._execution),
            window=(spec.start, spec.end),
        )
        universe = simulation.universe
        request = ChainRequest(
            underlying=universe.underlying,
            start=spec.start,
            end=spec.end,
            interval=self._market_data.coverage.interval,
            min_dte=universe.min_dte,
            max_dte=universe.max_dte,
            strikes_each_side=universe.strikes_each_side,
        )
        handle = RunHandle(f"local:{uuid.uuid4().hex}")
        task = asyncio.create_task(self._replay(simulation, request), name=f"backtest {handle}")
        self._runs[handle] = _Run(simulation, task)
        return handle

    @override
    async def progress(self, handle: RunHandle) -> BacktestProgress:
        run = self._run(handle)
        if not run.task.done():
            return BacktestProgress(RunStatus.RUNNING, run.simulation.progress)
        error = None if run.task.cancelled() else run.task.exception()
        if run.task.cancelled() or error is not None:
            del self._runs[handle]
            return BacktestProgress(
                RunStatus.FAILED, run.simulation.progress, str(error or "Run was cancelled")
            )
        return BacktestProgress(RunStatus.COMPLETED, 1.0)

    @override
    async def result(self, handle: RunHandle) -> BacktestResult:
        run = self._run(handle)
        await run.task
        del self._runs[handle]
        return run.simulation.result()

    async def _replay(self, simulation: TradingLoop, request: ChainRequest) -> None:
        steps = 0
        async for snapshot in self._market_data.feed(request):
            await simulation.step(snapshot)
            steps += 1
            if steps % _STEPS_PER_YIELD == 0:
                await asyncio.sleep(0)

    def _run(self, handle: RunHandle) -> _Run:
        try:
            return self._runs[handle]
        except KeyError:
            raise VendorRequestError(
                f"Unknown local run {handle}; runs are kept in memory and lost on restart"
            ) from None
