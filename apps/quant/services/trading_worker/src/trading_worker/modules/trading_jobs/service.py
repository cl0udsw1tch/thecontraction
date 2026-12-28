"""Runs claimed trading jobs: a strategy in the shared trading engine, its orders executed at
the trading job's broker.

Claiming, the lease and handing trading jobs back are ``database.queue.LeasedWorker``'s.

A paper trading job replays its data source's held chains over its window as fast as it
can, as a batch, through the broker's paper account; every ``checkpoint`` it records
progress and results so far and checks for a stop request. A reclaimed paper trading job
replays from the start: the replay is deterministic, so it ends where the first would have.

A live trading job trades a real broker account on a real-time chain stream until it's
stopped. It is guarded: the operator's risk limits veto entries and halt trading at the
loss limit, and the kill switch halts it at once. A halt closes what it can, then fails
the job with the reason. The engine's books are saved on every order and every
``checkpoint``, so a job reclaimed after a crash resumes from them; its order ids are
stable, so an order that was sent but not yet recorded is not sent twice.
"""

import asyncio
import logging
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from functools import partial
from typing import Final

from database.interface import TransactionScope
from database.queue import ClaimLostError, LeasedWorker, QueueOptions
from historical_data.interface import ChainSource
from historical_data.manager import HistoricalSources
from historical_data.types import ChainRequest
from live_data.interface import ChainSubscription
from live_data.manager import LiveSources
from market_types.market import ChainSnapshot
from plugin_framework import VendorKey
from strategies.registry import StrategyRegistry
from trading_engine import TradingEngine, Venue
from trading_jobs.models import AccountMode, TradingJob, TradingJobId
from trading_jobs.repository import TradingJobRepository
from trading_jobs.results import result_record
from trading_worker.modules.brokers.manager import Brokers
from trading_worker.modules.safeguards.kill_switch import KillSwitch
from trading_worker.modules.safeguards.limits import RiskGuard, RiskLimits

logger = logging.getLogger(__name__)

# Snapshots between yields to the event loop, so a replay doesn't starve lease renewals.
_STEPS_PER_YIELD: Final = 50
# Snapshots buffered between the data stream and the engine before the stream is slowed.
_FEED_BUFFER: Final = 100


@dataclass(frozen=True, slots=True, kw_only=True)
class WorkerOptions:
    default_broker: str  # For paper jobs that name none; live jobs must name theirs.
    checkpoint: timedelta
    # How long a halted or stopped live job keeps trying to close its trades (a leg
    # without a quote can't be closed until the stream quotes it again).
    flatten_timeout: timedelta
    limits: RiskLimits
    kill_switch: KillSwitch


class TradingJobWorker(LeasedWorker[TradingJob]):
    def __init__(
        self,
        trading_jobs: TransactionScope[TradingJobRepository],
        brokers: Brokers,
        historical_sources: HistoricalSources,
        live_sources: LiveSources,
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
        self._live_sources = live_sources
        self._strategies = strategies
        self._options = options

    async def execute(self, item: TradingJob) -> None:
        if item.stop_requested:
            # Asked to stop while its previous worker was running it.
            await self.update(item.id, TradingJob.mark_stopped)
            return
        if item.account_mode is AccountMode.LIVE:
            await self._trade_live(item)
            return
        broker = VendorKey(item.broker or self._options.default_broker)
        venue = self._brokers.venue(broker, item.account_mode)
        if item.broker is None:
            await self.update(item.id, partial(TradingJob.record_broker, broker=broker))
        await self._replay(
            item, self._historical_sources.chains(VendorKey(item.data_source)), venue
        )

    # --- Paper: replay held data -------------------------------------------------------

    async def _replay(self, item: TradingJob, source: ChainSource, venue: Venue) -> None:
        start, end = _window(item)
        parameters = self._strategies.validate_parameters(item.strategy_key, item.parameters)
        source.coverage.require(parameters.underlying, start, end, source.name)
        engine = TradingEngine(
            self._strategies.get(item.strategy_key)(parameters),
            item.initial_cash,
            venue,
            window=(start, end),
            order_prefix=f"{item.id}:",
        )
        universe = engine.universe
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
            await engine.step(snapshot)
            steps += 1
            if steps % _STEPS_PER_YIELD == 0:
                await asyncio.sleep(0)
            if time.monotonic() - last_checkpoint >= checkpoint:
                last_checkpoint = time.monotonic()
                if await self._checkpoint(item.id, engine):
                    await self._finish(item.id, engine, TradingJob.mark_stopped)
                    return
        await self._finish(item.id, engine, TradingJob.mark_completed)

    # --- Live: real-time data, a real account ------------------------------------------

    async def _trade_live(self, item: TradingJob) -> None:
        if item.broker is None:
            raise ValueError("A live trading job must name its broker; none is assumed")
        venue = self._brokers.venue(VendorKey(item.broker), AccountMode.LIVE)
        stream = self._live_sources.stream(VendorKey(item.data_source))
        parameters = self._strategies.validate_parameters(item.strategy_key, item.parameters)
        engine = TradingEngine(
            self._strategies.get(item.strategy_key)(parameters),
            item.initial_cash,
            venue,
            order_prefix=f"{item.id}:",
            guard=RiskGuard(self._options.limits, item.initial_cash),
        )
        if item.state is not None:
            engine.restore(item.state)
            logger.warning(
                "Resuming live trading job %s from its checkpoint (attempt %d): %d trades open",
                item.id,
                item.attempts,
                len(engine.portfolio.open_trades),
            )
        universe = engine.universe
        subscription = ChainSubscription(frozenset({universe.underlying}), universe.max_dte)
        feed = _Feed(stream.subscribe(subscription))
        try:
            await self._trade_until_halted(item.id, engine, feed)
        except ClaimLostError:
            raise
        except Exception as error:
            await self._save_books_quietly(item.id, engine)
            raise RuntimeError(
                f"{error}. Trades may be open at the broker: check the account."
            ) from error
        finally:
            await feed.close()

    async def _trade_until_halted(
        self, trading_job_id: TradingJobId, engine: TradingEngine, feed: "_Feed"
    ) -> None:
        checkpoint = self._options.checkpoint.total_seconds()
        saved_orders = engine.portfolio.order_count
        last_checkpoint = time.monotonic()
        while True:
            snapshot = await feed.next(checkpoint)
            if snapshot is not None:
                await engine.step(snapshot)
            halt = engine.halt_reason or self._options.kill_switch.reason()
            if halt is not None:
                await self._halt(trading_job_id, engine, feed, halt)
                return
            orders = engine.portfolio.order_count
            if orders != saved_orders or time.monotonic() - last_checkpoint >= checkpoint:
                saved_orders, last_checkpoint = orders, time.monotonic()
                if await self._checkpoint(trading_job_id, engine, keep_state=True):
                    await self._stop(trading_job_id, engine, feed)
                    return

    async def _halt(
        self, trading_job_id: TradingJobId, engine: TradingEngine, feed: "_Feed", reason: str
    ) -> None:
        """Trading must stop now: close what can be closed, then fail the job."""
        engine.halt(reason)
        remaining = await self._flatten(trading_job_id, engine, feed)
        message = reason[0].upper() + reason[1:]
        message += (
            f"; {remaining} trade(s) couldn't be closed and remain open: check the broker account"
            if remaining
            else "; every trade was closed"
        )
        logger.error("Live trading job %s halted: %s", trading_job_id, message)
        await self._finish(
            trading_job_id, engine, lambda job: job.mark_failed(message), keep_state=True
        )

    async def _stop(
        self, trading_job_id: TradingJobId, engine: TradingEngine, feed: "_Feed"
    ) -> None:
        """Stopped on request: close what can be closed, then finish the job."""
        engine.halt("stop requested")
        remaining = await self._flatten(trading_job_id, engine, feed)
        warning = (
            f"Stopped with {remaining} trade(s) still open: close them at the broker"
            if remaining
            else None
        )
        await self._finish(
            trading_job_id, engine, lambda job: job.mark_stopped(warning), keep_state=True
        )

    async def _flatten(
        self, trading_job_id: TradingJobId, engine: TradingEngine, feed: "_Feed"
    ) -> int:
        """Close the engine's open trades, retrying on new data (entries are halted) until
        none are left or ``flatten_timeout`` passes; how many remain open."""
        deadline = time.monotonic() + self._options.flatten_timeout.total_seconds()
        while True:
            remaining = await engine.flatten()
            left = deadline - time.monotonic()
            if remaining == 0 or left <= 0:
                break
            try:
                snapshot = await feed.next(min(left, 1.0))
                if snapshot is not None:
                    await engine.step(snapshot)
            except ClaimLostError:
                raise
            except Exception:
                logger.exception("Live data failed while closing the trades of %s", trading_job_id)
                break
        if remaining:
            logger.error("Couldn't close every trade of %s: %s", trading_job_id, engine.logs[-3:])
        return remaining

    # --- Records -----------------------------------------------------------------------

    async def _checkpoint(
        self, trading_job_id: TradingJobId, engine: TradingEngine, *, keep_state: bool = False
    ) -> bool:
        """Record progress and results so far (and, for live jobs, the books); whether a
        stop was requested."""
        async with self._trading_jobs() as trading_jobs:
            trading_job = await self.claimed(trading_jobs, trading_job_id)
            trading_job.report_progress(engine.progress)
            if keep_state:
                trading_job.save_state(engine.state())
            await trading_jobs.save_result(result_record(trading_job_id, engine.result()))
            return trading_job.stop_requested

    async def _finish(
        self,
        trading_job_id: TradingJobId,
        engine: TradingEngine,
        finish: Callable[[TradingJob], None],
        *,
        keep_state: bool = False,
    ) -> None:
        async with self._trading_jobs() as trading_jobs:
            trading_job = await self.claimed(trading_jobs, trading_job_id)
            trading_job.report_progress(engine.progress)
            if keep_state:
                trading_job.save_state(engine.state())
            await trading_jobs.save_result(result_record(trading_job_id, engine.result()))
            finish(trading_job)

    async def _save_books_quietly(
        self, trading_job_id: TradingJobId, engine: TradingEngine
    ) -> None:
        """After a failure, keep the books and results if the database allows; the failure
        matters more than not being able to."""
        try:
            await self._checkpoint(trading_job_id, engine, keep_state=True)
        except Exception:
            logger.exception("Couldn't save the books of %s after a failure", trading_job_id)


class _Feed:
    """Reads a snapshot stream in the background, so the worker can look at the kill
    switch and stop requests even while the stream is quiet."""

    def __init__(self, snapshots: AsyncIterator[ChainSnapshot]) -> None:
        self._snapshots = snapshots
        self._queue: asyncio.Queue[ChainSnapshot | Exception | None] = asyncio.Queue(_FEED_BUFFER)
        self._task = asyncio.create_task(self._pump(), name="live data feed")

    async def next(self, timeout: float) -> ChainSnapshot | None:
        """The next snapshot, or ``None`` if none came within ``timeout`` seconds."""
        try:
            item = await asyncio.wait_for(self._queue.get(), timeout)
        except TimeoutError:
            return None
        if item is None:
            raise RuntimeError("The live data stream ended")
        if isinstance(item, Exception):
            raise item
        return item

    async def close(self) -> None:
        self._task.cancel()
        await asyncio.gather(self._task, return_exceptions=True)
        aclose = getattr(self._snapshots, "aclose", None)
        if aclose is not None:
            await aclose()

    async def _pump(self) -> None:
        try:
            async for snapshot in self._snapshots:
                await self._queue.put(snapshot)
        except Exception as error:
            await self._queue.put(error)
        else:
            await self._queue.put(None)


def _window(trading_job: TradingJob) -> tuple[date, date]:
    if trading_job.start_date is None or trading_job.end_date is None:
        raise ValueError("A paper trading job needs its replay window")
    return trading_job.start_date, trading_job.end_date
