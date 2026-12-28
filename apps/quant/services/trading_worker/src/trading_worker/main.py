"""``quant-trading-worker``: runs trading jobs of one account mode (``ACCOUNT_MODE``).

Run any number of these against the API's database, paper and live workers as separate
deployments. ``--drain`` runs whatever is queued and exits (paper trading jobs are
batches); without it the worker waits for work until SIGINT or SIGTERM, then hands its
in-flight trading jobs back to the queue (a live one is resumed by the next worker).
"""

import argparse
import asyncio
import logging
import signal
from contextlib import AsyncExitStack
from datetime import timedelta
from functools import partial

from database.interface import scope
from database.manager import create_database
from database.queue import QueueOptions, WorkerId
from historical_data.manager import HistoricalSources
from live_data.manager import LiveSources
from object_store.manager import create_store
from strategies.registry import StrategyRegistry
from trading_jobs import postgres
from trading_jobs.models import AccountMode
from trading_worker.modules.brokers.manager import Brokers
from trading_worker.modules.trading_jobs.service import TradingJobWorker, WorkerOptions
from trading_worker.settings import Settings
from trading_worker.tables import load_tables


def queue_options(settings: Settings) -> QueueOptions:
    return QueueOptions(
        worker_id=WorkerId(settings.worker_id),
        lease=timedelta(seconds=settings.lease_seconds),
        queue_poll=timedelta(seconds=settings.queue_poll_seconds),
        max_attempts=settings.max_attempts,
        concurrency=settings.concurrency,
    )


async def serve(settings: Settings, *, drain: bool) -> None:
    if settings.account_mode is AccountMode.LIVE and not settings.live_trading_enabled:
        raise SystemExit(
            "ACCOUNT_MODE=live trades real money: set LIVE_TRADING_ENABLED=true to confirm"
        )
    load_tables()
    database = create_database(settings.database_backend)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for signum in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(signum, stop.set)
    try:
        # Vendor clients register on ``resources`` and are closed on shutdown.
        async with AsyncExitStack() as resources:
            worker = TradingJobWorker(
                scope(database, partial(postgres.repository, account_mode=settings.account_mode)),
                Brokers.discover(resources),
                HistoricalSources.discover(create_store(settings.storage_backend), resources),
                LiveSources.discover(resources),
                StrategyRegistry(),
                queue=queue_options(settings),
                options=WorkerOptions(
                    default_broker=settings.default_broker,
                    checkpoint=timedelta(seconds=settings.checkpoint_seconds),
                    flatten_timeout=timedelta(seconds=settings.flatten_timeout_seconds),
                    limits=settings.risk_limits,
                    kill_switch=settings.kill_switch,
                ),
            )
            logging.getLogger(__name__).info(
                "Trading worker %s started (%s)", settings.worker_id, settings.account_mode
            )
            await worker.serve(stop, drain=drain)
    finally:
        await database.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="quant-trading-worker", description=__doc__.split("\n")[0]
    )
    parser.add_argument("--drain", action="store_true", help="run what's queued, then exit")
    arguments = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    asyncio.run(serve(Settings(), drain=arguments.drain))


if __name__ == "__main__":
    main()
