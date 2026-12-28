import asyncio
import uuid
from dataclasses import dataclass
from typing import Final, override

from bayes_broker.vendors.errors import CoverageError, VendorRequestError
from bayes_broker.vendors.interface import BacktestEngine, MarketData
from bayes_broker.vendors.types import (
    BacktestProgress,
    BacktestResult,
    BacktestSpec,
    ChainRequest,
    EngineHandle,
    EngineStatus,
)

from .execution import ExecutionModel
from .simulation import BacktestSimulation

# Snapshots processed between yields to the event loop, so a long replay doesn't
# starve request handling.
_STEPS_PER_YIELD: Final = 50


@dataclass(slots=True)
class _Run:
    simulation: BacktestSimulation
    task: asyncio.Task[None]


class LocalBacktestEngine(BacktestEngine):
    """Runs backtests in-process by feeding a vendor's chain snapshots through a
    ``BacktestSimulation``. This is how data-only vendors become usable for backtests.

    Runs live in memory: a handle doesn't survive a process restart.
    """

    def __init__(self, market_data: MarketData, execution: ExecutionModel | None = None) -> None:
        self._market_data = market_data
        self._execution = execution or ExecutionModel()
        self._runs: dict[EngineHandle, _Run] = {}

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
    async def submit(self, spec: BacktestSpec) -> EngineHandle:
        self.validate(spec)
        simulation = BacktestSimulation(spec, self._execution)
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
        handle = EngineHandle(f"local:{uuid.uuid4().hex}")
        task = asyncio.create_task(self._replay(simulation, request), name=f"backtest {handle}")
        self._runs[handle] = _Run(simulation, task)
        return handle

    @override
    async def progress(self, handle: EngineHandle) -> BacktestProgress:
        run = self._run(handle)
        if not run.task.done():
            return BacktestProgress(EngineStatus.RUNNING, run.simulation.progress)
        error = None if run.task.cancelled() else run.task.exception()
        if run.task.cancelled() or error is not None:
            del self._runs[handle]
            return BacktestProgress(
                EngineStatus.FAILED, run.simulation.progress, str(error or "Run was cancelled")
            )
        return BacktestProgress(EngineStatus.COMPLETED, 1.0)

    @override
    async def result(self, handle: EngineHandle) -> BacktestResult:
        run = self._run(handle)
        await run.task
        del self._runs[handle]
        return run.simulation.result()

    async def _replay(self, simulation: BacktestSimulation, request: ChainRequest) -> None:
        steps = 0
        async for snapshot in self._market_data.feed(request):
            simulation.step(snapshot)
            steps += 1
            if steps % _STEPS_PER_YIELD == 0:
                await asyncio.sleep(0)

    def _run(self, handle: EngineHandle) -> _Run:
        try:
            return self._runs[handle]
        except KeyError:
            raise VendorRequestError(
                f"Unknown local run {handle}; runs are kept in memory and lost on restart"
            ) from None
