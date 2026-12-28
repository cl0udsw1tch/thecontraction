"""The trading worker's settings: its account mode, plugins, default broker and queue knobs.

Plugins read their own settings (``DATABASE_URL``, ``AWS__*``, brokers' credentials).
"""

import os
import socket

from pydantic import Field, PositiveFloat, PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict

import trading_worker.environment  # noqa: F401  (loads services/trading_worker/.env)
from trading_jobs.models import AccountMode


def _default_worker_id() -> str:
    return f"{socket.gethostname()}:{os.getpid()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    # Which trading jobs this worker runs. Paper and live workers are separate
    # deployments of this service, so live credentials and limits stay away from paper.
    account_mode: AccountMode = AccountMode.PAPER
    database_backend: str = "postgres"
    storage_backend: str = "s3"
    # Trading jobs that don't name a broker use this one (paper: the simulated account).
    default_broker: str = "paper"
    worker_id: str = Field(default_factory=_default_worker_id, min_length=1, max_length=255)
    concurrency: PositiveInt = 1  # Trading jobs this worker runs at once.
    queue_poll_seconds: PositiveFloat = 5.0
    # How often a running trading job records progress and results so far, and checks for
    # a stop request.
    checkpoint_seconds: PositiveFloat = 5.0
    lease_seconds: PositiveFloat = 120.0
    max_attempts: PositiveInt = 3
