"""``quant-backtest-worker``: the worker that claims queued backtest runs and executes them.

Run any number of these against the API's database. ``--drain`` executes whatever is
queued and exits (e.g. a scheduled batch task); without it the worker waits for work
until SIGINT or SIGTERM, then hands its in-flight runs back to the queue.
"""

import argparse
import asyncio
import logging
import signal
from contextlib import AsyncExitStack
from datetime import timedelta

from backtest_jobs import postgres
from backtest_worker.modules.backtesters.manager import Backtesters
from backtest_worker.modules.runs.service import RunOptions, RunWorker
from backtest_worker.settings import Settings
from backtest_worker.tables import load_tables
from database.interface import scope
from database.manager import create_database
from database.queue import QueueOptions, WorkerId
from historical_data.manager import HistoricalSources
from object_store.manager import create_store
from strategies.registry import StrategyRegistry


def queue_options(settings: Settings) -> QueueOptions:
    return QueueOptions(
        worker_id=WorkerId(settings.worker_id),
        lease=timedelta(seconds=settings.lease_seconds),
        queue_poll=timedelta(seconds=settings.queue_poll_seconds),
        max_attempts=settings.max_attempts,
        concurrency=settings.concurrency,
    )


async def serve(settings: Settings, *, drain: bool) -> None:
    load_tables()
    database = create_database(settings.database_backend)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for signum in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(signum, stop.set)
    try:
        # Vendor clients register on ``resources`` and are closed on shutdown.
        async with AsyncExitStack() as resources:
            historical_sources = HistoricalSources.discover(
                create_store(settings.storage_backend), resources
            )
            worker = RunWorker(
                scope(database, postgres.repository),
                Backtesters.discover(historical_sources, resources),
                StrategyRegistry(),
                queue_options(settings),
                RunOptions(
                    default_backtester=settings.default_backtester,
                    progress_poll=timedelta(seconds=settings.progress_poll_seconds),
                ),
            )
            logging.getLogger(__name__).info("Worker %s started", settings.worker_id)
            await worker.serve(stop, drain=drain)
    finally:
        await database.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="quant-backtest-worker", description=__doc__.split("\n")[0]
    )
    parser.add_argument("--drain", action="store_true", help="execute what's queued, then exit")
    arguments = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    asyncio.run(serve(Settings(), drain=arguments.drain))


if __name__ == "__main__":
    main()
