"""Runs claimed trading jobs: a strategy in the shared trading engine, its orders executed at
the trading job's broker.

Claiming, the lease and handing trading jobs back are ``database.queue.LeasedWorker``'s.
A paper trading job replays its data source's held chains over its window as fast as it
can, as a batch, through the broker's paper account; every ``checkpoint`` it records
progress and results so far and checks for a stop request. A reclaimed paper trading job
replays from the start: the replay is deterministic, so it ends where the first would have.
"""

import asyncio
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from functools import partial
from typing import Final

from database.interface import TransactionScope
from database.queue import LeasedWorker, QueueOptions
from errors import VendorNotImplementedError
from historical_data.interface import ChainSource
from historical_data.manager import HistoricalSources
from historical_data.types import ChainRequest
from plugin_framework import VendorKey
from strategies.registry import StrategyRegistry
from trading_engine import TradingEngine, Venue
from trading_jobs.models import AccountMode, TradingJob, TradingJobId
from trading_jobs.repository import TradingJobRepository
from trading_jobs.results import result_record
from trading_worker.modules.brokers.manager import Brokers

# Snapshots between yields to the event loop, so a replay doesn't starve lease renewals.
_STEPS_PER_YIELD: Final = 50


@dataclass(frozen=True, slots=True, kw_only=True)
class WorkerOptions:
    default_broker: str
    checkpoint: timedelta


class TradingJobWorker(LeasedWorker[TradingJob]):
    def __init__(
        self,
        trading_jobs: TransactionScope[TradingJobRepository],
        brokers: Brokers,
        historical_sources: HistoricalSources,
        strategies: StrategyRegistry,
        *,
        queue: QueueOptions,
        options: WorkerOptions,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        super().__init__(trading_jobs, queue, clock=clock)
        self._trading_jobs = trading_jobs
        self._brokers = brokers
        self._historical_sources = historical_sources
        self._strategies = strategies
        self._options = options

    async def execute(self, item: TradingJob) -> None:
        if item.stop_requested:
            # Asked to stop while its previous worker was running it.
            await self.update(item.id, TradingJob.mark_stopped)
            return
        if item.account_mode is AccountMode.LIVE:
            raise VendorNotImplementedError("The trading worker", "live trading")
        broker = VendorKey(item.broker or self._options.default_broker)
        venue = self._brokers.venue(broker, item.account_mode)
        if item.broker is None:
            await self.update(item.id, partial(TradingJob.record_broker, broker=broker))
        await self._replay(
            item, self._historical_sources.chains(VendorKey(item.data_source)), venue
        )

    async def _replay(self, item: TradingJob, source: ChainSource, venue: Venue) -> None:
        start, end = _window(item)
        parameters = self._strategies.validate_parameters(item.strategy_key, item.parameters)
        source.coverage.require(parameters.underlying, start, end, source.name)
        loop = TradingEngine(
            self._strategies.get(item.strategy_key)(parameters),
            item.initial_cash,
            venue,
            window=(start, end),
            order_prefix=f"{item.id}:",
        )
        universe = loop.universe
        request = ChainRequest(
            underlying=universe.underlying,
            start=start,
            end=end,
            interval=source.coverage.interval,
            min_dte=universe.min_dte,
            max_dte=universe.max_dte,
            strikes_each_side=universe.strikes_each_side,
        )
        checkpoint = self._options.checkpoint.total_seconds()
        last_checkpoint = time.monotonic()
        steps = 0
        async for snapshot in source.feed(request):
            await loop.step(snapshot)
            steps += 1
            if steps % _STEPS_PER_YIELD == 0:
                await asyncio.sleep(0)
            if time.monotonic() - last_checkpoint >= checkpoint:
                last_checkpoint = time.monotonic()
                if await self._checkpoint(item.id, loop):
                    await self._finish(item.id, loop, TradingJob.mark_stopped)
                    return
        await self._finish(item.id, loop, TradingJob.mark_completed)

    async def _checkpoint(self, trading_job_id: TradingJobId, loop: TradingEngine) -> bool:
        """Record progress and results so far; whether a stop was requested."""
        async with self._trading_jobs() as trading_jobs:
            trading_job = await self.claimed(trading_jobs, trading_job_id)
            trading_job.report_progress(loop.progress)
            await trading_jobs.save_result(result_record(trading_job_id, loop.result()))
            return trading_job.stop_requested

    async def _finish(
        self,
        trading_job_id: TradingJobId,
        loop: TradingEngine,
        finish: Callable[[TradingJob], None],
    ) -> None:
        async with self._trading_jobs() as trading_jobs:
            trading_job = await self.claimed(trading_jobs, trading_job_id)
            trading_job.report_progress(loop.progress)
            await trading_jobs.save_result(result_record(trading_job_id, loop.result()))
            finish(trading_job)


def _window(trading_job: TradingJob) -> tuple[date, date]:
    if trading_job.start_date is None or trading_job.end_date is None:
        raise ValueError("A paper trading job needs its replay window")
    return trading_job.start_date, trading_job.end_date
