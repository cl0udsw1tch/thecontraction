"""Runs claimed deployments: a strategy in the shared trading loop, its orders executed at
the deployment's broker.

Claiming, the lease and handing deployments back are ``database.queue.LeasedWorker``'s.
A paper deployment replays its data source's held chains over its window as fast as it
can, as a batch, through the broker's paper account; every ``checkpoint`` it records
progress and results so far and checks for a stop request. A reclaimed paper deployment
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
from deployment_jobs.models import AccountMode, Deployment, DeploymentId
from deployment_jobs.repository import DeploymentRepository
from deployment_jobs.results import result_record
from domain.errors import VendorNotImplementedError
from domain.plugins import VendorKey
from historical_data.interface import ChainSource
from historical_data.manager import HistoricalSources
from historical_data.types import ChainRequest
from strategies.registry import StrategyRegistry
from trading_engine.modules.brokers.manager import Brokers
from trading_loop import TradingLoop, Venue

# Snapshots between yields to the event loop, so a replay doesn't starve lease renewals.
_STEPS_PER_YIELD: Final = 50


@dataclass(frozen=True, slots=True, kw_only=True)
class EngineOptions:
    default_broker: str
    checkpoint: timedelta


class DeploymentWorker(LeasedWorker[Deployment]):
    def __init__(
        self,
        deployments: TransactionScope[DeploymentRepository],
        brokers: Brokers,
        historical_sources: HistoricalSources,
        strategies: StrategyRegistry,
        *,
        queue: QueueOptions,
        options: EngineOptions,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        super().__init__(deployments, queue, clock=clock)
        self._deployments = deployments
        self._brokers = brokers
        self._historical_sources = historical_sources
        self._strategies = strategies
        self._options = options

    async def execute(self, item: Deployment) -> None:
        if item.stop_requested:
            # Asked to stop while its previous engine was running it.
            await self.update(item.id, Deployment.mark_stopped)
            return
        if item.account_mode is AccountMode.LIVE:
            raise VendorNotImplementedError("The trading engine", "live trading")
        broker = VendorKey(item.broker or self._options.default_broker)
        venue = self._brokers.venue(broker, item.account_mode)
        if item.broker is None:
            await self.update(item.id, partial(Deployment.record_broker, broker=broker))
        await self._replay(
            item, self._historical_sources.chains(VendorKey(item.data_source)), venue
        )

    async def _replay(self, item: Deployment, source: ChainSource, venue: Venue) -> None:
        start, end = _window(item)
        parameters = self._strategies.validate_parameters(item.strategy_key, item.parameters)
        source.coverage.require(parameters.underlying, start, end, source.name)
        loop = TradingLoop(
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
                    await self._finish(item.id, loop, Deployment.mark_stopped)
                    return
        await self._finish(item.id, loop, Deployment.mark_completed)

    async def _checkpoint(self, deployment_id: DeploymentId, loop: TradingLoop) -> bool:
        """Record progress and results so far; whether a stop was requested."""
        async with self._deployments() as deployments:
            deployment = await self.claimed(deployments, deployment_id)
            deployment.report_progress(loop.progress)
            await deployments.save_result(result_record(deployment_id, loop.result()))
            return deployment.stop_requested

    async def _finish(
        self,
        deployment_id: DeploymentId,
        loop: TradingLoop,
        finish: Callable[[Deployment], None],
    ) -> None:
        async with self._deployments() as deployments:
            deployment = await self.claimed(deployments, deployment_id)
            deployment.report_progress(loop.progress)
            await deployments.save_result(result_record(deployment_id, loop.result()))
            finish(deployment)


def _window(deployment: Deployment) -> tuple[date, date]:
    if deployment.start_date is None or deployment.end_date is None:
        raise ValueError("A paper deployment needs its replay window")
    return deployment.start_date, deployment.end_date
