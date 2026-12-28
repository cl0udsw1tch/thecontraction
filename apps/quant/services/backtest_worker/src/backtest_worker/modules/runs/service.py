"""Executes claimed backtest runs on their backtester and records what happens.

Claiming, the lease and handing runs back are ``database.queue.LeasedWorker``'s; this
adds what a run needs: pick its backtester, submit it (or resume a QuantConnect run from
its handle), follow its progress and store its result.
"""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from functools import partial

from backtest_jobs.models import BacktestRun, BacktestRunId
from backtest_jobs.repository import BacktestRepository
from backtest_worker.modules.backtesters.interface import Backtester
from backtest_worker.modules.backtesters.manager import Backtesters
from backtest_worker.modules.backtesters.types import BacktestSpec, RunHandle, RunStatus
from database.interface import TransactionScope
from database.queue import LeasedWorker, QueueOptions
from plugin_framework import VendorKey
from strategies.registry import StrategyRegistry

from .results import result_record


@dataclass(frozen=True, slots=True, kw_only=True)
class RunOptions:
    default_backtester: str
    progress_poll: timedelta  # Between status checks of a running backtest.


class RunWorker(LeasedWorker[BacktestRun]):
    def __init__(
        self,
        runs: TransactionScope[BacktestRepository],
        backtesters: Backtesters,
        strategies: StrategyRegistry,
        queue: QueueOptions,
        options: RunOptions,
        *,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        super().__init__(runs, queue, clock=clock)
        self._runs = runs
        self._backtesters = backtesters
        self._strategies = strategies
        self._options = options

    async def execute(self, item: BacktestRun) -> None:
        key = VendorKey(item.backtester or self._options.default_backtester)
        backtester = self._backtesters.get(key)
        spec = self._spec(item)
        if item.backtester_handle is not None and backtester.resumable:
            handle = RunHandle(item.backtester_handle)
        else:
            backtester.validate(spec)
            handle = await backtester.submit(spec)
            await self.update(
                item.id, partial(BacktestRun.record_submission, backtester=key, handle=handle)
            )
        await self._await_completion(item.id, backtester, handle)

    async def _await_completion(
        self, run_id: BacktestRunId, backtester: Backtester, handle: RunHandle
    ) -> None:
        while True:
            progress = await backtester.progress(handle)
            match progress.status:
                case RunStatus.RUNNING:
                    await self.update(
                        run_id, partial(BacktestRun.report_progress, progress=progress.progress)
                    )
                case RunStatus.FAILED:
                    message = progress.error or "The backtester reported a failure"
                    await self.update(run_id, partial(BacktestRun.mark_failed, error=message))
                    return
                case RunStatus.COMPLETED:
                    result = await backtester.result(handle)
                    async with self._runs() as runs:
                        run = await self.claimed(runs, run_id)
                        run.mark_completed()
                        await runs.add_result(result_record(run_id, result))
                    return
            await asyncio.sleep(self._options.progress_poll.total_seconds())

    def _spec(self, run: BacktestRun) -> BacktestSpec:
        return BacktestSpec(
            name=f"{run.strategy_key}-{run.id}",
            strategy_key=run.strategy_key,
            parameters=self._strategies.validate_parameters(run.strategy_key, run.parameters),
            start=run.start_date,
            end=run.end_date,
            initial_cash=run.initial_cash,
        )
