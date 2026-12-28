"""The trading worker's settings: its account mode, plugins, default broker and queue knobs.

Plugins read their own settings (``DATABASE_URL``, ``AWS__*``, brokers' credentials).
"""

import os
import socket
from pathlib import Path

from pydantic import Field, PositiveFloat, PositiveInt
from pydantic_settings import BaseSettings, SettingsConfigDict

import trading_worker.environment  # noqa: F401  (loads services/trading_worker/.env)
from trading_jobs.models import AccountMode
from trading_worker.environment import SERVICE_ROOT
from trading_worker.modules.safeguards.kill_switch import KillSwitch
from trading_worker.modules.safeguards.limits import RiskLimits


def _default_worker_id() -> str:
    return f"{socket.gethostname()}:{os.getpid()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    # Which trading jobs this worker runs. Paper and live workers are separate
    # deployments of this service, so live credentials and limits stay away from paper.
    account_mode: AccountMode = AccountMode.PAPER
    # A worker in live mode refuses to start unless this is set: trading real money is
    # something the operator turns on, not a side effect of ACCOUNT_MODE.
    live_trading_enabled: bool = False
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

    # Live safeguards (see modules/safeguards). Defaults are cautious; they are the
    # operator's, so no trading job can raise them.
    flatten_timeout_seconds: PositiveFloat = 60.0  # How long a halt keeps trying to close trades.
    kill_switch_file: Path = SERVICE_ROOT / "KILL_SWITCH"
    risk_max_order_quantity: PositiveInt = 1  # Combos in one order.
    risk_max_open_trades: PositiveInt = 3
    risk_max_collateral_fraction: PositiveFloat = 0.5  # Of the starting cash.
    risk_max_loss_fraction: PositiveFloat = 0.1  # Equity below this far under the start halts.

    @property
    def risk_limits(self) -> RiskLimits:
        return RiskLimits(
            max_order_quantity=self.risk_max_order_quantity,
            max_open_trades=self.risk_max_open_trades,
            max_collateral_fraction=self.risk_max_collateral_fraction,
            max_loss_fraction=self.risk_max_loss_fraction,
        )

    @property
    def kill_switch(self) -> KillSwitch:
        return KillSwitch(self.kill_switch_file)
