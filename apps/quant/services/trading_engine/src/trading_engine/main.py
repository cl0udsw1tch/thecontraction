"""``quant-trading-engine``: runs deployments of one account mode (``ACCOUNT_MODE``).

Run any number of these against the API's database, paper and live engines as separate
deployments. ``--drain`` runs whatever is queued and exits (paper deployments are
batches); without it the engine waits for work until SIGINT or SIGTERM, then hands its
in-flight deployments back to the queue.
"""

import argparse
import asyncio
import logging
import signal
from contextlib import AsyncExitStack
from datetime import timedelta
from functools import partial

from data_sources.manager import DataSources
from deployments import postgres
from deployments.models import AccountMode
from persistence.db.interface import scope
from persistence.db.manager import create_database
from persistence.queue import QueueOptions, WorkerId
from persistence.storage.manager import create_store
from portable.strategies.registry import StrategyRegistry
from trading_engine.modules.brokers.manager import Brokers
from trading_engine.modules.deployments.service import DeploymentWorker, EngineOptions
from trading_engine.settings import Settings
from trading_engine.tables import load_tables


def queue_options(settings: Settings) -> QueueOptions:
    return QueueOptions(
        worker_id=WorkerId(settings.worker_id),
        lease=timedelta(seconds=settings.lease_seconds),
        queue_poll=timedelta(seconds=settings.queue_poll_seconds),
        max_attempts=settings.max_attempts,
        concurrency=settings.concurrency,
    )


async def serve(settings: Settings, *, drain: bool) -> None:
    if settings.account_mode is AccountMode.LIVE:
        raise SystemExit("Live trading isn't available yet: it needs the engine's safeguards")
    load_tables()
    database = create_database(settings.database_backend)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for signum in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(signum, stop.set)
    try:
        # Vendor clients register on ``resources`` and are closed on shutdown.
        async with AsyncExitStack() as resources:
            worker = DeploymentWorker(
                scope(database, partial(postgres.repository, account_mode=settings.account_mode)),
                Brokers.discover(resources),
                DataSources.discover(create_store(settings.storage_backend), resources),
                StrategyRegistry(),
                queue=queue_options(settings),
                options=EngineOptions(
                    default_broker=settings.default_broker,
                    checkpoint=timedelta(seconds=settings.checkpoint_seconds),
                ),
            )
            logging.getLogger(__name__).info(
                "Trading engine %s started (%s)", settings.worker_id, settings.account_mode
            )
            await worker.serve(stop, drain=drain)
    finally:
        await database.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="quant-trading-engine", description=__doc__.split("\n")[0]
    )
    parser.add_argument("--drain", action="store_true", help="run what's queued, then exit")
    arguments = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    asyncio.run(serve(Settings(), drain=arguments.drain))


if __name__ == "__main__":
    main()
