"""Claims queued backtest runs and drives each to completion.

A worker claims the oldest claimable run under a lease and renews the lease while the
run executes. Every write goes through ``_claimed``, which re-reads the run locked and
only if this worker still holds it: once a lease is lost (the worker stalled past it and
another took the run), the run is abandoned here instead of being written twice.
"""

import asyncio
import contextlib
import logging
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from functools import partial

from backtest_runs.models import BacktestRun, BacktestRunId, BacktestStatus, WorkerId
from backtest_runs.repository import BacktestRepository
from backtests.modules.backtesters.interface import Backtester
from backtests.modules.backtesters.manager import Backtesters
from backtests.modules.backtesters.types import BacktestSpec, RunHandle, RunStatus
from core.plugins import VendorKey
from persistence.db.interface import TransactionScope
from portable.strategies.registry import StrategyRegistry

from .results import result_record

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True, kw_only=True)
class WorkerOptions:
    worker_id: WorkerId
    default_backtester: str
    lease: timedelta
    progress_poll: timedelta
    queue_poll: timedelta
    max_attempts: int
    concurrency: int


class ClaimLostError(Exception):
    """This worker's lease on a run expired and the run moved on without it."""


class RunWorker:
    def __init__(
        self,
        runs: TransactionScope[BacktestRepository],
        backtesters: Backtesters,
        strategies: StrategyRegistry,
        options: WorkerOptions,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._runs = runs
        self._backtesters = backtesters
        self._strategies = strategies
        self._options = options
        self._now = clock

    async def serve(self, stop: asyncio.Event, *, drain: bool = False) -> None:
        """Claim and execute runs until ``stop`` is set, ``concurrency`` at a time. With
        ``drain``, return once the queue has nothing left to claim instead of waiting."""
        async with asyncio.TaskGroup() as slots:
            for _ in range(self._options.concurrency):
                slots.create_task(self._slot(stop, drain=drain))

    async def claim(self) -> BacktestRun | None:
        """Claim the oldest claimable run for this worker, or ``None`` if there is none.

        A run whose earlier claims all expired ``max_attempts`` times is failed instead:
        something about it keeps killing workers."""
        while True:
            async with self._runs() as runs:
                now = self._now()
                run = await runs.next_claimable(now)
                if run is None:
                    return None
                if run.attempts >= self._options.max_attempts:
                    run.mark_failed(
                        f"Abandoned: {run.attempts} workers' claims expired before it finished"
                    )
                    continue
                run.claim(self._options.worker_id, self._options.lease, now)
                return run

    async def process(self, run: BacktestRun, stop: asyncio.Event | None = None) -> None:
        """Execute a claimed run while renewing its lease. If the lease is lost the run is
        dropped; if ``stop`` is set first, it goes back to the queue."""
        work = asyncio.create_task(self._execute(run), name=f"backtest run {run.id}")
        keeper = asyncio.create_task(self._keep_claim(run.id), name=f"lease on {run.id}")
        stopping = asyncio.create_task((stop or asyncio.Event()).wait())
        try:
            await asyncio.wait({work, keeper, stopping}, return_when=asyncio.FIRST_COMPLETED)
            if not work.done():
                work.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await work
                if stopping.done():
                    await self._release(run.id)
                else:
                    logger.warning("Lost the claim on run %s; another worker has it", run.id)
            elif isinstance(work.exception(), ClaimLostError):
                logger.warning("Lost the claim on run %s; another worker has it", run.id)
        finally:
            for task in (keeper, stopping):
                task.cancel()
            await asyncio.gather(keeper, stopping, return_exceptions=True)

    async def _slot(self, stop: asyncio.Event, *, drain: bool) -> None:
        while not stop.is_set():
            run = await self.claim()
            if run is None:
                if drain:
                    return
                with contextlib.suppress(TimeoutError):
                    await asyncio.wait_for(stop.wait(), self._options.queue_poll.total_seconds())
                continue
            logger.info("Claimed run %s (attempt %d)", run.id, run.attempts)
            await self.process(run, stop)

    async def _execute(self, claimed: BacktestRun) -> None:
        try:
            key = VendorKey(claimed.backtester or self._options.default_backtester)
            backtester = self._backtesters.get(key)
            spec = self._spec(claimed)
            if claimed.backtester_handle is not None and backtester.resumable:
                handle = RunHandle(claimed.backtester_handle)
            else:
                backtester.validate(spec)
                handle = await backtester.submit(spec)
                await self._update(
                    claimed.id,
                    partial(BacktestRun.record_submission, backtester=key, handle=handle),
                )
            await self._await_completion(claimed.id, backtester, handle)
        except (ClaimLostError, asyncio.CancelledError):
            raise
        except Exception as error:
            logger.exception("Backtest run %s failed", claimed.id)
            with contextlib.suppress(ClaimLostError):
                await self._update(claimed.id, partial(BacktestRun.mark_failed, error=str(error)))

    async def _await_completion(
        self, run_id: BacktestRunId, backtester: Backtester, handle: RunHandle
    ) -> None:
        while True:
            progress = await backtester.progress(handle)
            match progress.status:
                case RunStatus.RUNNING:
                    await self._update(
                        run_id, partial(BacktestRun.report_progress, progress=progress.progress)
                    )
                case RunStatus.FAILED:
                    message = progress.error or "The backtester reported a failure"
                    await self._update(run_id, partial(BacktestRun.mark_failed, error=message))
                    return
                case RunStatus.COMPLETED:
                    result = await backtester.result(handle)
                    async with self._runs() as runs:
                        run = await self._claimed(runs, run_id)
                        run.mark_completed()
                        await runs.add_result(result_record(run_id, result))
                    return
            await asyncio.sleep(self._options.progress_poll.total_seconds())

    async def _keep_claim(self, run_id: BacktestRunId) -> None:
        """Renew the lease every third of its length; return once it's lost."""
        interval = self._options.lease.total_seconds() / 3
        while True:
            await asyncio.sleep(interval)
            try:
                await self._update(run_id, self._renew)
            except ClaimLostError:
                return

    def _renew(self, run: BacktestRun) -> None:
        run.renew(self._options.lease, self._now())

    async def _release(self, run_id: BacktestRunId) -> None:
        with contextlib.suppress(ClaimLostError):
            await self._update(run_id, BacktestRun.release)
            logger.info("Released run %s back to the queue", run_id)

    async def _update(self, run_id: BacktestRunId, change: Callable[[BacktestRun], None]) -> None:
        async with self._runs() as runs:
            change(await self._claimed(runs, run_id))

    async def _claimed(self, runs: BacktestRepository, run_id: BacktestRunId) -> BacktestRun:
        run = await runs.get_claimed(run_id, self._options.worker_id)
        if run is None or run.status is not BacktestStatus.RUNNING:
            raise ClaimLostError(f"Run {run_id} is no longer claimed by this worker")
        return run

    def _spec(self, run: BacktestRun) -> BacktestSpec:
        return BacktestSpec(
            name=f"{run.strategy_key}-{run.id}",
            strategy_key=run.strategy_key,
            parameters=self._strategies.validate_parameters(run.strategy_key, run.parameters),
            start=run.start_date,
            end=run.end_date,
            initial_cash=run.initial_cash,
        )
