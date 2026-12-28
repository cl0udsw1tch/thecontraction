"""The backtest worker's settings: its plugins, its default backtester and its queue knobs.

Plugins read their own settings (``DATABASE_URL``, ``AWS__*``, ``QUANTCONNECT__*``).
"""

import os
import socket

from pydantic import Field, PositiveFloat, PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict

import backtest_worker.environment  # noqa: F401  (loads services/backtest_worker/.env into the environment)


def _default_worker_id() -> str:
    return f"{socket.gethostname()}:{os.getpid()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    database_backend: str = "postgres"
    storage_backend: str = "s3"
    # Runs that don't name a backtester use this one: a backtester plugin key
    # (quantconnect) or a data source with option chains, replayed by the simulator.
    default_backtester: str = "options_dataset_hist"
    # Names this worker in the runs it claims. Must differ between live workers.
    worker_id: str = Field(default_factory=_default_worker_id, min_length=1, max_length=255)
    concurrency: PositiveInt = 1  # Runs this worker executes at once.
    queue_poll_seconds: PositiveFloat = 5.0  # Wait between looks at an empty queue.
    progress_poll_seconds: PositiveFloat = 10.0  # Between status checks of a running backtest.
    # A claim lasts this long unless renewed (every third of it). After a crash, the run
    # waits at most this long before another worker takes it.
    lease_seconds: PositiveFloat = 120.0
    max_attempts: PositiveInt = 3  # Claims per run before it's failed as abandoned.
